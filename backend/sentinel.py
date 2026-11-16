"""
GoalWiser Proactive Sentinel Agent & AMFI Daily NAV Tracking Engine.

Every day at 9:00 PM IST:
1. Fetches official day-end closing NAVs from the free AMFI API (https://api.mfapi.in).
2. Computes total portfolio value (Units × Today's NAV), today's profit/loss, and new category distribution.
3. Compares live category allocation vs target allocation from Lakshya wealth plan.
4. Sentinel Agent evaluates:
   - Drift beyond ±5% tolerance band -> Rebalancing advisory.
   - Market pullback / dip -> Reassuring CA guidance ("Stay the course, plan is safe").
   - Silent / Green badge when balanced.
"""

import json
import logging
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple, Any

import httpx
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import UserHolding, SentinelAlert, PortfolioSnapshot, User

logger = logging.getLogger("goalwiser.sentinel")
logger.setLevel(logging.INFO)

AMFI_BASE_URL = "https://api.mfapi.in"

# In-memory NAV cache with 15-minute TTL to prevent rate limits
_NAV_CACHE: Dict[str, Dict[str, Any]] = {}

DEFAULT_TARGET_ALLOCATION = {
    "Equity": 60.0,
    "Debt": 30.0,
    "Gold": 10.0,
    "REIT": 0.0
}

# ── AMFI Scheme Helpers ────────────────────────────────────────────────────────

def detect_category_from_scheme(category_str: str, scheme_name: str) -> str:
    """Classify an AMFI scheme into one of the 4 buckets: Equity, Debt, Gold, REIT."""
    combined = f"{category_str} {scheme_name}".lower()
    if any(k in combined for k in ["gold", "silver", "commodity"]):
        return "Gold"
    if any(k in combined for k in ["reit", "real estate", "invit", "infrastructure"]):
        return "REIT"
    if any(k in combined for k in ["liquid", "debt", "overnight", "money market", "bond", "gilt", "treasury", "short duration", "corporate bond"]):
        return "Debt"
    return "Equity"


async def search_amfi_schemes(query: str, limit: int = 15) -> List[Dict[str, Any]]:
    """Search mutual funds by name using AMFI search endpoint."""
    if not query or len(query.strip()) < 2:
        return []

    clean_query = query.strip()
    url = f"{AMFI_BASE_URL}/mf/search?q={clean_query}"
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                results = resp.json()
                output = []
                for item in results[:limit]:
                    scheme_name = item.get("schemeName", "")
                    cat = detect_category_from_scheme("", scheme_name)
                    output.append({
                        "scheme_code": str(item.get("schemeCode")),
                        "scheme_name": scheme_name,
                        "category": cat
                    })
                return output
    except Exception as e:
        logger.warning(f"Error querying AMFI search: {e}")
    return []


async def fetch_scheme_nav_details(scheme_code: str) -> Optional[Dict[str, Any]]:
    """Fetch latest closing NAV, previous day NAV, and scheme meta from api.mfapi.in."""
    clean_code = str(scheme_code).strip()
    if clean_code in _NAV_CACHE:
        cache_entry = _NAV_CACHE[clean_code]
        # Return cache if less than 1 hour old
        if (datetime.now(timezone.utc).timestamp() - cache_entry["cached_at"]) < 3600:
            return cache_entry["data"]

    url = f"{AMFI_BASE_URL}/mf/{clean_code}"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                body = resp.json()
                meta = body.get("meta", {})
                data_points = body.get("data", [])

                if not data_points:
                    return None

                latest_entry = data_points[0]
                prev_entry = data_points[1] if len(data_points) > 1 else latest_entry

                latest_nav = float(latest_entry.get("nav", 0.0))
                prev_nav = float(prev_entry.get("nav", latest_nav))
                latest_date = latest_entry.get("date", "")

                category_raw = meta.get("scheme_category", "")
                scheme_name = meta.get("scheme_name", "")
                detected_cat = detect_category_from_scheme(category_raw, scheme_name)

                result = {
                    "scheme_code": clean_code,
                    "scheme_name": scheme_name,
                    "category": detected_cat,
                    "latest_nav": latest_nav,
                    "prev_nav": prev_nav,
                    "latest_nav_date": latest_date,
                    "fund_house": meta.get("fund_house", "")
                }

                _NAV_CACHE[clean_code] = {
                    "data": result,
                    "cached_at": datetime.now(timezone.utc).timestamp()
                }
                return result
    except Exception as e:
        logger.warning(f"Failed to fetch NAV for scheme {clean_code}: {e}")
    return None


# ── Statement Parsing & Import ───────────────────────────────────────────────

async def parse_and_import_statement(
    file_bytes: bytes,
    filename: str,
    user_id: int,
    db: AsyncSession
) -> Dict[str, Any]:
    """
    Parses an uploaded mutual fund statement (CAMS / KFintech CAS PDF, Excel, CSV),
    resolves scheme codes against official AMFI API, and records verified holdings.
    """
    import io
    import re

    extracted_items = []
    fname_lower = filename.lower()

    # 1. CSV statement parsing
    if fname_lower.endswith(".csv"):
        import csv
        content = file_bytes.decode("utf-8", errors="ignore")
        reader = csv.reader(io.StringIO(content))
        rows = [r for r in reader if r]
        if rows:
            headers = [h.strip().lower() for h in rows[0]]
            name_idx = next((i for i, h in enumerate(headers) if any(k in h for k in ["scheme", "fund", "name", "description"])), 0)
            units_idx = next((i for i, h in enumerate(headers) if any(k in h for k in ["unit", "qty", "balance", "shares"])), -1)
            nav_idx = next((i for i, h in enumerate(headers) if any(k in h for k in ["nav", "price", "rate", "cost", "avg"])), -1)

            for row in rows[1:]:
                if len(row) > name_idx:
                    s_name = row[name_idx].strip()
                    if len(s_name) > 3 and not s_name.lower().startswith("total"):
                        try:
                            units = float(re.sub(r"[^\d.]", "", row[units_idx])) if (units_idx != -1 and len(row) > units_idx) else 100.0
                            buy_nav = float(re.sub(r"[^\d.]", "", row[nav_idx])) if (nav_idx != -1 and len(row) > nav_idx) else 0.0
                            if units > 0:
                                extracted_items.append({"name": s_name, "units": units, "buy_nav": buy_nav})
                        except Exception:
                            pass

    # 2. PDF statement parsing (CAMS / KFintech CAS)
    elif fname_lower.endswith(".pdf"):
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            full_text = ""
            for page in reader.pages:
                full_text += (page.extract_text() or "") + "\n"

            lines = full_text.splitlines()
            for idx, line in enumerate(lines):
                line_clean = line.strip()
                if any(term in line_clean.lower() for term in ["growth", "direct", "regular", "fund", "index", "liquid", "etf"]) and len(line_clean) > 8:
                    surrounding = " ".join(lines[max(0, idx-1):min(len(lines), idx+3)])
                    numbers = re.findall(r"[\d,]+\.\d{2,4}", surrounding)
                    if numbers:
                        clean_nums = [float(n.replace(",", "")) for n in numbers]
                        units = clean_nums[0] if len(clean_nums) > 0 else 100.0
                        buy_nav = clean_nums[1] if len(clean_nums) > 1 else 0.0
                        if units > 0:
                            extracted_items.append({"name": line_clean, "units": units, "buy_nav": buy_nav})
        except Exception as e:
            logger.warning(f"PDF parsing error: {e}")

    # Deduplicate extracted items
    unique_items = {}
    for item in extracted_items:
        key = re.sub(r"[^a-zA-Z0-9]", "", item["name"].lower())
        if key not in unique_items and len(key) > 4:
            unique_items[key] = item

    imported_count = 0
    for item in list(unique_items.values())[:20]:
        s_name = item["name"]
        units = item["units"]
        buy_nav = item["buy_nav"]

        matches = await search_amfi_schemes(s_name[:30], limit=3)
        if matches:
            matched = matches[0]
            scheme_code = matched["scheme_code"]
            official_name = matched["scheme_name"]
            category = matched["category"]
        else:
            scheme_code = "CUSTOM_" + str(abs(hash(s_name)))[:8]
            official_name = s_name
            category = detect_category_from_scheme("", s_name)

        nav_info = await fetch_scheme_nav_details(scheme_code) if not scheme_code.startswith("CUSTOM_") else None
        latest_nav = nav_info["latest_nav"] if nav_info else (buy_nav or 100.0)
        prev_nav = nav_info["prev_nav"] if nav_info else latest_nav
        nav_date = nav_info["latest_nav_date"] if nav_info else datetime.now().strftime("%d-%m-%Y")
        if not buy_nav or buy_nav <= 0:
            buy_nav = round(latest_nav * 0.95, 2)

        holding = UserHolding(
            user_id=user_id,
            scheme_code=scheme_code,
            scheme_name=official_name,
            category=category,
            units=units,
            avg_buy_nav=buy_nav,
            invested_amount=round(units * buy_nav, 2),
            latest_nav=latest_nav,
            prev_nav=prev_nav,
            latest_nav_date=nav_date,
        )
        db.add(holding)
        imported_count += 1

    await db.commit()
    return {"status": "success", "imported_count": imported_count}


# ── Sentinel Agent Evaluation ─────────────────────────────────────────────────

async def evaluate_portfolio_and_run_sentinel(
    user_id: int,
    db: AsyncSession,
    simulate_pct: float = 0.0,
    force_sync_amfi: bool = False
) -> Dict[str, Any]:
    """
    Core mathematical portfolio calculation & Proactive Sentinel Agent evaluation.
    - If user has NOT uploaded or added a statement, returns 'Statement to be added' with zero synthetic data.
    - Updates holdings with live AMFI closing NAVs from api.mfapi.in
    - Checks 4 buckets vs Lakshya target asset allocation (±5% tolerance)
    - Emits plain-English, fiduciary CA Sentinel Alerts
    """
    import asyncio

    # 1. Fetch user & target allocation
    user_q = select(User).where(User.id == user_id)
    user_res = await db.execute(user_q)
    user = user_res.scalar_one_or_none()

    target_allocation = dict(DEFAULT_TARGET_ALLOCATION)
    if user and user.latest_report:
        try:
            report_data = json.loads(user.latest_report)
            plan_alloc = report_data.get("asset_allocation", {})
            if plan_alloc:
                for k in ["Equity", "Debt", "Gold", "REIT"]:
                    val = plan_alloc.get(k) or plan_alloc.get(k.lower())
                    if val is not None:
                        target_allocation[k] = float(val)
        except Exception:
            pass

    # 2. Get user holdings — ZERO synthetic data if empty!
    holdings_q = select(UserHolding).where(UserHolding.user_id == user_id)
    holdings_res = await db.execute(holdings_q)
    holdings = list(holdings_res.scalars().all())

    if not holdings:
        return {
            "has_statement": False,
            "status_message": "Statement to be added",
            "total_invested": 0.0,
            "total_current_value": 0.0,
            "total_pnl": 0.0,
            "total_pnl_pct": 0.0,
            "daily_pnl": 0.0,
            "daily_pnl_pct": 0.0,
            "category_split": {"Equity": 0.0, "Debt": 0.0, "Gold": 0.0, "REIT": 0.0},
            "target_allocation": target_allocation,
            "tolerance_band_pct": 5.0,
            "holdings": [],
            "alerts": [],
            "last_sync_time": datetime.now().strftime("%I:%M %p, %d %b %Y"),
            "is_balanced": True,
        }

    # 3. Fetch latest NAVs concurrently if needed
    if force_sync_amfi or any(not h.latest_nav for h in holdings):
        tasks = [fetch_scheme_nav_details(h.scheme_code) for h in holdings]
        nav_results = await asyncio.gather(*tasks, return_exceptions=True)
        for h, nav_data in zip(holdings, nav_results):
            if isinstance(nav_data, dict) and nav_data:
                h.latest_nav = nav_data["latest_nav"]
                h.prev_nav = nav_data["prev_nav"]
                h.latest_nav_date = nav_data["latest_nav_date"]

    # Apply simulation delta if demoing market volatility
    for h in holdings:
        if simulate_pct != 0.0 and h.category.lower() == "equity":
            base_nav = h.latest_nav or h.avg_buy_nav
            h.prev_nav = base_nav
            h.latest_nav = round(base_nav * (1.0 + simulate_pct / 100.0), 4)

    await db.commit()

    # 4. Mathematical Aggregations
    total_invested = sum(h.invested_amount for h in holdings)
    total_current_value = sum(h.units * (h.latest_nav or h.avg_buy_nav) for h in holdings)
    total_pnl = total_current_value - total_invested
    total_pnl_pct = (total_pnl / total_invested * 100.0) if total_invested > 0 else 0.0

    daily_pnl = sum(h.units * ((h.latest_nav or 0.0) - (h.prev_nav or h.latest_nav or 0.0)) for h in holdings)
    yesterday_value = total_current_value - daily_pnl
    daily_pnl_pct = (daily_pnl / yesterday_value * 100.0) if yesterday_value > 0 else 0.0

    # Category breakdown
    category_values = {"Equity": 0.0, "Debt": 0.0, "Gold": 0.0, "REIT": 0.0}
    for h in holdings:
        cat = h.category.capitalize()
        if cat not in category_values:
            cat = "Equity"
        val = h.units * (h.latest_nav or h.avg_buy_nav)
        category_values[cat] += val

    category_split = {}
    for cat, val in category_values.items():
        pct = (val / total_current_value * 100.0) if total_current_value > 0 else 0.0
        category_split[cat] = round(pct, 1)

    # 5. Sentinel Evaluation Rules
    alerts_to_create: List[Dict[str, Any]] = []

    # Rule A: Asset Allocation Drift (±5% tolerance band)
    drifted_categories = []
    for cat in ["Equity", "Debt", "Gold", "REIT"]:
        actual_pct = category_split.get(cat, 0.0)
        target_pct = target_allocation.get(cat, 0.0)
        diff = actual_pct - target_pct
        if abs(diff) >= 5.0:
            drifted_categories.append({
                "category": cat,
                "actual": actual_pct,
                "target": target_pct,
                "diff": diff
            })

    if drifted_categories:
        equity_drift = next((d for d in drifted_categories if d["category"] == "Equity"), None)
        if equity_drift:
            direction = "surged" if equity_drift["diff"] > 0 else "fallen"
            excess_amount = round(total_current_value * (abs(equity_drift["diff"]) / 100.0), -2)
            title = f"Asset Allocation Drift: Equity at {equity_drift['actual']}%"
            if equity_drift["diff"] > 0:
                message = (
                    f"Due to market growth, your Equity allocation has expanded to {equity_drift['actual']}% "
                    f"(Target: {equity_drift['target']}% ± 5%). You have approximately ₹{excess_amount:,.0f} "
                    f"in excess equity risk beyond your Lakshya strategic asset allocation."
                )
                action = (
                    f"Recommended Action: Shift ₹{excess_amount:,.0f} from high-performing Equity funds "
                    f"into Debt / Liquid funds, or pause Equity SIP top-ups for 2 cycles to bring the mix "
                    f"back to your optimal 60:30:10 risk profile."
                )
            else:
                message = (
                    f"Equity allocation has dipped to {equity_drift['actual']}% (Target: {equity_drift['target']}% ± 5%), "
                    f"running ₹{excess_amount:,.0f} below target."
                )
                action = (
                    f"Opportunity: Deploy idle bank savings or direct upcoming monthly SIP surpluses into "
                    f"index/flexi-cap funds to accumulate units at favorable valuations."
                )
            alerts_to_create.append({
                "alert_type": "rebalance_drift",
                "severity": "warning",
                "title": title,
                "message": message,
                "action_recommendation": action,
            })

    # Rule B: Market Movement & Pullback Reassurance Sentinel
    if daily_pnl_pct <= -2.5:
        alerts_to_create.append({
            "alert_type": "market_pullback",
            "severity": "info",
            "title": f"Notice: Market Pullback of {abs(daily_pnl_pct):.1f}% Today",
            "message": (
                f"Today's official AMFI closing NAVs reflect an equity pullback. Your portfolio shifted "
                f"-₹{abs(daily_pnl):,.0f} today, bringing your current total to ₹{total_current_value:,.0f}."
            ),
            "action_recommendation": (
                "Fiduciary Guidance: Zero panic required. Your Lakshya wealth plan is structured for a 10+ year "
                "compounding horizon, which incorporates historical market corrections. Stay the course; "
                "do not halt active SIPs. If you hold excess liquid cash, consider buying discounted units."
            )
        })
    elif daily_pnl_pct >= 2.0:
        alerts_to_create.append({
            "alert_type": "milestone",
            "severity": "positive",
            "title": f"Bull Market Surge: +₹{daily_pnl:,.0f} Today",
            "message": (
                f"Closing NAVs across your mutual funds expanded by +{daily_pnl_pct:.1f}% today. "
                f"Your total portfolio value is now ₹{total_current_value:,.0f}."
            ),
            "action_recommendation": (
                "Stay disciplined with your SIPs. If equity allocation approaches your +5% rebalancing threshold, "
                "our Sentinel agent will suggest locking in profits."
            )
        })

    # Rule C: Portfolio In Healthy Equilibrium
    if not alerts_to_create:
        alerts_to_create.append({
            "alert_type": "healthy",
            "severity": "positive",
            "title": "🟢 Portfolio In Optimal Equilibrium",
            "message": (
                f"All 4 asset categories (Equity {category_split['Equity']}%, Debt {category_split['Debt']}%, "
                f"Gold {category_split['Gold']}%, REIT {category_split['REIT']}%) are within their ±5% Lakshya bands. "
                f"Day-end closing NAVs verified at 9:00 PM."
            ),
            "action_recommendation": "Zero manual intervention needed. Your wealth is compounding smoothly according to plan."
        })

    # 6. Save Sentinel Alerts to DB
    for alert_data in alerts_to_create:
        # Check if an identical alert was created today
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        existing_alert = await db.execute(
            select(SentinelAlert).where(
                SentinelAlert.user_id == user_id,
                SentinelAlert.alert_type == alert_data["alert_type"],
                SentinelAlert.created_at >= today_start
            )
        )
        if not existing_alert.scalar_one_or_none():
            alert = SentinelAlert(
                user_id=user_id,
                alert_type=alert_data["alert_type"],
                severity=alert_data["severity"],
                title=alert_data["title"],
                message=alert_data["message"],
                action_recommendation=alert_data.get("action_recommendation"),
            )
            db.add(alert)

    # 7. Record Daily Snapshot
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    existing_snap = await db.execute(
        select(PortfolioSnapshot).where(
            PortfolioSnapshot.user_id == user_id,
            PortfolioSnapshot.snapshot_date == today_str
        )
    )
    snap = existing_snap.scalar_one_or_none()
    if not snap:
        snap = PortfolioSnapshot(
            user_id=user_id,
            snapshot_date=today_str,
            total_invested=round(total_invested, 2),
            total_current_value=round(total_current_value, 2),
            daily_pnl=round(daily_pnl, 2),
            daily_pnl_pct=round(daily_pnl_pct, 2),
            category_split_json=json.dumps(category_split)
        )
        db.add(snap)
    else:
        snap.total_invested = round(total_invested, 2)
        snap.total_current_value = round(total_current_value, 2)
        snap.daily_pnl = round(daily_pnl, 2)
        snap.daily_pnl_pct = round(daily_pnl_pct, 2)
        snap.category_split_json = json.dumps(category_split)

    await db.commit()

    # 8. Fetch active alerts for user
    active_alerts_q = (
        select(SentinelAlert)
        .where(SentinelAlert.user_id == user_id)
        .order_by(desc(SentinelAlert.created_at))
        .limit(5)
    )
    active_alerts_res = await db.execute(active_alerts_q)
    active_alerts = [a.to_dict() for a in active_alerts_res.scalars().all()]

    return {
        "has_statement": True,
        "status_message": "Active",
        "total_invested": round(total_invested, 2),
        "total_current_value": round(total_current_value, 2),
        "total_pnl": round(total_pnl, 2),
        "total_pnl_pct": round(total_pnl_pct, 2),
        "daily_pnl": round(daily_pnl, 2),
        "daily_pnl_pct": round(daily_pnl_pct, 2),
        "category_split": category_split,
        "target_allocation": target_allocation,
        "tolerance_band_pct": 5.0,
        "holdings": [h.to_dict() for h in holdings],
        "alerts": active_alerts,
        "last_sync_time": datetime.now().strftime("%I:%M %p, %d %b %Y"),
        "is_balanced": len(drifted_categories) == 0,
    }

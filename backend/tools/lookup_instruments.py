"""
lookup_instruments.py — Instrument data tool for Lakshya agents
================================================================
Called by the Instrument Recommendation Agent as a LangChain tool.
Returns a list of investment instrument categories matching the given
filters, sourced from the Live-NSE-BSE-MCP (IndianAPI-powered) for
dynamic data, with a local cache layer and static fallbacks.

Data sources
------------
  Dynamic (via IndianAPI):
    - NSE/BSE equity index constituents (Nifty50, Nifty100, Nifty500)
    - Mutual fund categories (AMFI categorization via IndianAPI)

  Database (tools/fd_rates.py → PostgreSQL fd_rates table):
    - FD rates: one row per (bank_name, tenure_months), upserted on each
      weekly refresh. Falls back to static estimates if DB is unreachable.

  Static (tools/static_data.py):
    - PPF, EPF rates
    - SGB details

API reference: https://indianapi.in/docs
Base URL     : https://api.indianapi.in
Auth         : X-Api-Key header (set INDIAN_API_KEY env var)
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Literal, TypedDict

import requests

from .cache import get_cached, set_cached
from .fd_rates import get_fd_rates as _db_get_fd_rates
from .static_data import get_ppf_rate, get_sgb_details

# Load .env from the Goalwiser project root (three levels up: tools → backend → Goalwiser)
_ENV_FILE = Path(__file__).resolve().parent.parent.parent / ".env"
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=_ENV_FILE, override=False)
except ImportError:
    pass  # dotenv not installed; env vars must already be set

# ─── Configuration ─────────────────────────────────────────────────────────────────────────────
INDIAN_API_BASE: str = os.getenv("INDIAN_API_BASE", "https://api.indianapi.in")
INDIAN_API_KEY: str  = os.getenv("INDIAN_API_KEY", "")
REQUEST_TIMEOUT: int = 10   # seconds

# GoldAPI.io — primary source for gold prices
# Endpoint : GET https://www.goldapi.io/api/XAU/INR
# Auth     : x-access-token header
# Response : { price_gram_24k, price_gram_22k, price_gram_21k, price_gram_18k, ... }
# Free key : https://www.goldapi.io
GOLD_API_BASE: str = os.getenv("GOLD_API_BASE", "https://www.goldapi.io/api")
GOLD_API_KEY: str  = os.getenv("GOLD_API_KEY", "")

# Cache TTLs — shorter for price data, longer for structural/category data
PRICE_CACHE_TTL: int  = 3600       # 1 hour — gold price, stock quotes
STRUCT_CACHE_TTL: int = 604800     # 7 days  — index constituents, MF categories

AssetClass = Literal["equity", "debt", "gold", "reit"]
RiskProfile = Literal["Conservative", "Moderate", "Aggressive"]


class Instrument(TypedDict):
    name: str                    # category / product name shown to user
    type: str                    # category label
    typical_return_range: str    # informational, NOT a guarantee
    tax_notes: str               # India-specific tax treatment
    monthly_min: float           # minimum suggested monthly investment (₹)


# ─── Equity stock category mapping by risk profile ────────────────────────────
# Conservative: large-cap / blue-chip only (stocks capped at 15% of equity bucket)
# Moderate    : large-cap + flexi-cap (stocks capped at 25% of equity bucket)
# Aggressive  : full range — large/mid/small-cap, sector (no cap)

_EQUITY_CATEGORIES: dict[RiskProfile, list[Instrument]] = {
    "Conservative": [
        {
            "name": "Nifty 50 Index Fund (UTI / DSP / HDFC Direct Index)",
            "type": "Index Fund",
            "typical_return_range": "10–12% p.a. (long-run historical)",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "Canara Robeco Bluechip Equity Fund (Direct Growth)",
            "type": "Large Cap Fund",
            "typical_return_range": "11–13% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "DSP Top 100 Equity / ICICI Prudential Bluechip",
            "type": "Large Cap Fund",
            "typical_return_range": "10–13% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "Large-Cap Bluechip Stocks (Reliance, TCS, HDFC Bank)",
            "type": "Individual Stocks — Large Cap",
            "typical_return_range": "Varies; blue-chip historical avg ~12% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 1000.0,
        },
    ],
    "Moderate": [
        {
            "name": "Canara Robeco Flexi Cap Fund (Direct Growth)",
            "type": "Diversified Equity Fund",
            "typical_return_range": "12–15% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "DSP Flexi Cap Fund / Parag Parikh Flexi Cap",
            "type": "Diversified Equity Fund",
            "typical_return_range": "12–15% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "UTI / HDFC Nifty 50 Index Fund (Direct Growth)",
            "type": "Index Fund",
            "typical_return_range": "10–13% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "DSP Nifty Next 50 Index / Large & MidCap Fund",
            "type": "Large & MidCap Fund",
            "typical_return_range": "12–15% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
    ],
    "Aggressive": [
        {
            "name": "Canara Robeco Emerging Equities / Small Cap Fund",
            "type": "Mid & Small Cap Fund",
            "typical_return_range": "14–18% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "DSP Midcap Fund / Nippon India Small Cap",
            "type": "Mid & Small Cap Fund",
            "typical_return_range": "14–18% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
        {
            "name": "Parag Parikh / Canara Robeco Flexi Cap Fund",
            "type": "Diversified Equity Fund",
            "typical_return_range": "12–16% p.a.",
            "tax_notes": "LTCG >₹1L taxed at 12.5% after 1yr; STCG 20%",
            "monthly_min": 500.0,
        },
    ],
}

_DEBT_CATEGORIES: dict = {
    "short": [   # timeline < 3yr
        {
            "name": "Fixed Deposit (FD)",
            "type": "Fixed Deposit",
            "typical_return_range": "6.5–9% p.a. (varies by bank/tenure)",
            "tax_notes": "Interest taxed as income at slab rate; "
                         "TDS applicable above ₹40k/yr interest",
            "monthly_min": 1000.0,
        },
        {
            "name": "Liquid Fund",
            "type": "Liquid Fund",
            "typical_return_range": "6–7.5% p.a.",
            "tax_notes": "STCG at slab rate if held < 3yr; "
                         "post-2023: no indexation benefit",
            "monthly_min": 500.0,
        },
    ],
    "long": [    # timeline >= 3yr
        {
            "name": "Debt Mutual Fund (Medium to Long Duration)",
            "type": "Debt Mutual Fund",
            "typical_return_range": "6.5–8.5% p.a.",
            "tax_notes": "Taxed as income at slab rate (indexation removed Apr 2023); "
                         "roughly equivalent to FD now",
            "monthly_min": 500.0,
        },
        {
            "name": "Fixed Deposit (Partial)",
            "type": "Fixed Deposit",
            "typical_return_range": "7–9% p.a.",
            "tax_notes": "Interest taxed as income at slab rate",
            "monthly_min": 1000.0,
        },
        {
            "name": "PPF (Public Provident Fund)",
            "type": "PPF",
            "typical_return_range": "7.1% p.a. (current, EEE tax status)",
            "tax_notes": "EEE: contributions deductible u/s 80C, "
                         "interest tax-free, maturity tax-free",
            "monthly_min": 500.0,
        },
    ],
}

_GOLD_CATEGORIES: dict = {
    "sgb": {
        "name": "Sovereign Gold Bond (SGB)",
        "type": "Sovereign Gold Bond",
        "typical_return_range": "Gold price appreciation + 2.5% p.a. coupon",
        "tax_notes": "Capital gains at maturity (8yr) EXEMPT from tax; "
                     "coupon interest taxed as income; LTCG if sold before "
                     "maturity: 20% with indexation or 10% without",
        "monthly_min": 5000.0,
    },
    "etf": {
        "name": "Gold ETF / Gold Mutual Fund",
        "type": "Gold ETF",
        "typical_return_range": "Tracks gold price; ~8–10% p.a. long-run",
        "tax_notes": "LTCG 12.5% after 1yr; STCG at slab rate; "
                     "no coupon income",
        "monthly_min": 500.0,
    },
}

_REIT_CATEGORIES: list[Instrument] = [
    {
        "name": "REIT Index Fund / FOF",
        "type": "REIT Fund",
        "typical_return_range": "8–12% p.a. (rental yield + price appreciation)",
        "tax_notes": "Dividend income taxed as income; "
                     "LTCG >₹1L at 12.5% after 1yr; SEBI-regulated",
        "monthly_min": 500.0,
    },
    {
        "name": "Direct REIT Units (NSE-listed)",
        "type": "Direct REIT",
        "typical_return_range": "8–11% p.a.",
        "tax_notes": "Same as REIT Fund; minimum lot size typically ₹200–300",
        "monthly_min": 200.0,
    },
]


# ─── IndianAPI helpers ────────────────────────────────────────────────────────

def _api_headers() -> dict:
    if not INDIAN_API_KEY:
        raise EnvironmentError(
            "INDIAN_API_KEY is not set. Add it to your .env file:\n"
            "  INDIAN_API_KEY=your_key_here\n"
            "Get a free key at: https://indianapi.in"
        )
    return {"X-Api-Key": INDIAN_API_KEY}


def fetch_nifty50_constituents() -> list[dict]:
    """
    Fetch live Nifty 50 constituent stocks from IndianAPI.
    Cached for TTL_SECONDS (default 7 days).

    Returns a list of dicts with keys: symbol, company_name, sector,
    market_cap_cr, last_price.
    """
    cache_key = "nifty50_constituents"
    cached = get_cached(cache_key)
    if cached is not None:
        return cached

    url = f"{INDIAN_API_BASE}/nse/index_stocks"
    params = {"index": "NIFTY 50"}
    try:
        resp = requests.get(url, headers=_api_headers(), params=params,
                            timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        # IndianAPI returns {"data": [...]} for index stocks
        stocks = data.get("data", data) if isinstance(data, dict) else data
        set_cached(cache_key, stocks)
        return stocks
    except Exception as exc:
        print(f"[lookup_instruments] ⚠️  Nifty50 fetch failed: {exc}")
        return []


def fetch_nifty100_constituents() -> list[dict]:
    """Fetch Nifty 100 constituents (used for Moderate profile stocks)."""
    cache_key = "nifty100_constituents"
    cached = get_cached(cache_key)
    if cached is not None:
        return cached

    url = f"{INDIAN_API_BASE}/nse/index_stocks"
    params = {"index": "NIFTY 100"}
    try:
        resp = requests.get(url, headers=_api_headers(), params=params,
                            timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        stocks = data.get("data", data) if isinstance(data, dict) else data
        set_cached(cache_key, stocks)
        return stocks
    except Exception as exc:
        print(f"[lookup_instruments] ⚠️  Nifty100 fetch failed: {exc}")
        return []


def fetch_mutual_fund_categories() -> list[dict]:
    """
    Fetch mutual fund categories from IndianAPI.
    Returns AMFI-standard categories (Equity/Debt/Hybrid/etc.).
    """
    cache_key = "mf_categories"
    cached = get_cached(cache_key)
    if cached is not None:
        return cached

    url = f"{INDIAN_API_BASE}/mutual_funds"
    try:
        resp = requests.get(url, headers=_api_headers(), timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        categories = data.get("data", data) if isinstance(data, dict) else data
        set_cached(cache_key, categories)
        return categories
    except Exception as exc:
        print(f"[lookup_instruments] ⚠️  MF categories fetch failed: {exc}")
        return []


def fetch_fd_rates(
    bank_name: str | None = None,
    tenure_months: int | None = None,
) -> list[dict]:
    """
    Return FD rates for major banks from the PostgreSQL fd_rates table.

    The table stores one row per (bank_name, tenure_months) and is refreshed
    in-place on each weekly update — no history, just the current snapshot.
    Falls back gracefully to static estimates if the database is unreachable.

    Parameters
    ----------
    bank_name     : optional — filter to a single bank
    tenure_months : optional — filter to a specific tenure in months

    Returns
    -------
    list of dicts with keys:
        bank_name, tenure_months, interest_rate, senior_rate,
        last_updated, source
    """
    return _db_get_fd_rates(bank_name=bank_name, tenure_months=tenure_months)


def fetch_gold_price() -> dict:
    """
    Fetch the live 24-karat gold price (per gram and per 10g, INR).

    Source waterfall
    ----------------
    1. **GoldAPI.io** (primary) — returns purity-specific gram prices in INR
       directly (price_gram_24k, 22k, 21k, 18k). Set GOLD_API_KEY in .env.
       Endpoint: GET https://www.goldapi.io/api/XAU/INR
       Auth    : x-access-token header

    2. **IndianAPI** (secondary fallback) — if GoldAPI key not set or fails.
       Returns a single price figure that is normalised to per-10g.

    3. **Static fallback** — embedded estimate used when both live sources
       are unavailable (demo-day safety net).

    Returns
    -------
    dict with keys:
      - price_per_10g_inr  : float  — 24K gold price per 10 grams (INR)
      - price_per_gram_inr : float  — 24K price per 1 gram (INR)
      - price_gram_22k     : float | None
      - price_gram_21k     : float | None
      - price_gram_18k     : float | None
      - unit               : str
      - source             : str    — which source provided the price
      - as_of              : str    — ISO timestamp or date string
    """
    cache_key = "gold_price_live"
    cached = get_cached(cache_key)
    if cached is not None:
        return cached

    # ── 1. GoldAPI.io (primary) ───────────────────────────────────────────────
    if GOLD_API_KEY:
        url = f"{GOLD_API_BASE}/XAU/INR"
        try:
            resp = requests.get(
                url,
                headers={"x-access-token": GOLD_API_KEY, "Content-Type": "application/json"},
                timeout=REQUEST_TIMEOUT,
            )
            resp.raise_for_status()
            data = resp.json()

            price_gram_24k = float(data["price_gram_24k"])
            result = {
                "price_per_gram_inr":  round(price_gram_24k, 2),
                "price_per_10g_inr":   round(price_gram_24k * 10, 2),
                "price_gram_22k":      round(float(data["price_gram_22k"]), 2) if data.get("price_gram_22k") else None,
                "price_gram_21k":      round(float(data["price_gram_21k"]), 2) if data.get("price_gram_21k") else None,
                "price_gram_18k":      round(float(data["price_gram_18k"]), 2) if data.get("price_gram_18k") else None,
                "unit":                "INR per gram (24K) — GoldAPI.io",
                "source":              "GoldAPI.io live",
                "as_of":               str(data.get("timestamp", "latest")),
            }
            set_cached(cache_key, result)
            return result

        except Exception as exc:
            print(f"[lookup_instruments] ⚠️  GoldAPI fetch failed: {exc} — trying IndianAPI")

    # ── 2. IndianAPI (secondary) ──────────────────────────────────────────────
    if INDIAN_API_KEY:
        url = f"{INDIAN_API_BASE}/gold_price"
        try:
            resp = requests.get(url, headers=_api_headers(), timeout=REQUEST_TIMEOUT)
            resp.raise_for_status()
            data = resp.json()
            raw_price = (
                data.get("price")
                or data.get("gold_price")
                or data.get("rate")
                or data.get("data", {}).get("price")
            )
            if raw_price is None:
                raise ValueError(f"Unexpected IndianAPI gold response: {data}")

            price_10g = float(raw_price)
            result = {
                "price_per_10g_inr":  price_10g,
                "price_per_gram_inr": round(price_10g / 10, 2),
                "price_gram_22k":     None,
                "price_gram_21k":     None,
                "price_gram_18k":     None,
                "unit":               "INR per 10 grams (24K) — IndianAPI",
                "source":             "IndianAPI live",
                "as_of":              data.get("timestamp", data.get("date", "latest")),
            }
            set_cached(cache_key, result)
            return result

        except EnvironmentError:
            pass
        except Exception as exc:
            print(f"[lookup_instruments] ⚠️  IndianAPI gold fetch failed: {exc}")

    # ── 3. Static fallback ────────────────────────────────────────────────────
    print("[lookup_instruments] ℹ️  Using static gold price fallback.")
    return {
        "price_per_10g_inr":  87000.0,
        "price_per_gram_inr": 8700.0,
        "price_gram_22k":     7975.0,
        "price_gram_21k":     7612.0,
        "price_gram_18k":     6525.0,
        "unit":               "INR per gram (24K) — static fallback",
        "source":             "static fallback — set GOLD_API_KEY or INDIAN_API_KEY for live price",
        "as_of":              "2026-08-01 (static)",
    }


def fetch_stock_quote(symbol: str) -> dict:
    """
    Fetch a live stock quote for an NSE symbol from IndianAPI.
    Cached for PRICE_CACHE_TTL (default 1 hour).

    Parameters
    ----------
    symbol : str — NSE ticker symbol, e.g. "RELIANCE", "TCS", "INFY"

    Returns
    -------
    dict with keys:
      - symbol           : str
      - company_name     : str
      - last_price       : float  — last traded price (₹)
      - day_change_pct   : float  — intraday % change
      - market_cap_cr    : float | None  — market cap in ₹ crore
      - sector           : str | None
      - source           : str    — "IndianAPI live" or "unavailable"
    """
    symbol = symbol.upper().strip()
    cache_key = f"stock_quote_{symbol}"
    cached = get_cached(cache_key)
    if cached is not None:
        return cached

    url = f"{INDIAN_API_BASE}/stock"
    params = {"name": symbol}
    try:
        resp = requests.get(url, headers=_api_headers(), params=params,
                            timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        # IndianAPI /stock returns a single stock object or {"data": {...}}
        stock = data.get("data", data) if isinstance(data, dict) else data
        result = {
            "symbol":         stock.get("symbol", symbol),
            "company_name":   stock.get("companyName") or stock.get("company_name", ""),
            "last_price":     float(stock.get("currentPrice") or stock.get("last_price", 0)),
            "day_change_pct": float(stock.get("percentChange") or stock.get("day_change_pct", 0)),
            "market_cap_cr":  stock.get("marketCap") or stock.get("market_cap_cr"),
            "sector":         stock.get("sector"),
            "source":         "IndianAPI live",
        }
        set_cached(cache_key, result)
        return result

    except EnvironmentError:
        pass
    except Exception as exc:
        print(f"[lookup_instruments] ⚠️  Stock quote fetch failed for {symbol}: {exc}")

    return {
        "symbol": symbol,
        "company_name": "",
        "last_price": 0.0,
        "day_change_pct": 0.0,
        "market_cap_cr": None,
        "sector": None,
        "source": "unavailable — API key not set or request failed",
    }


# ─── Main tool function ───────────────────────────────────────────────────────

def lookup_instruments(
    asset_class: AssetClass,
    risk_profile: RiskProfile,
    timeline_years: float,
    instrument_types: list[str] | None = None,
) -> list[Instrument]:
    """
    Return a list of investment instruments matching the given filters.

    This is the primary tool called by the Instrument Recommendation Agent.
    All returned data is grounded in real sources (IndianAPI / static tables)
    — the agent must NEVER invent fund names or rates.

    Parameters
    ----------
    asset_class       : "equity" | "debt" | "gold" | "reit"
    risk_profile      : "Conservative" | "Moderate" | "Aggressive"
    timeline_years    : investment horizon in years
    instrument_types  : optional filter; if provided, only return instruments
                        whose `type` matches one of the listed strings

    Returns
    -------
    list[Instrument] — each with name, type, typical_return_range,
                       tax_notes, monthly_min

    Raises
    ------
    ValueError if asset_class is not one of the four valid values.

    Notes
    -----
    Individual stock recommendations for Conservative and Moderate profiles
    follow the capped allocation rules defined in the Instrument
    Recommendation Agent's system prompt:
      - Conservative : stocks allowed only if timeline > 10yr, cap 15%
      - Moderate     : stocks allowed only if timeline >  7yr, cap 25%
      - Aggressive   : stocks allowed if timeline > 7yr, no cap
    The tool returns the stock category regardless — the AGENT applies
    the cap rules and decides the monthly allocation amounts.
    """
    asset_class = asset_class.lower()

    if asset_class == "equity":
        instruments = _get_equity_instruments(risk_profile, timeline_years)

    elif asset_class == "debt":
        bucket = "short" if timeline_years < 3 else "long"
        instruments = list(_DEBT_CATEGORIES[bucket])
        # Annotate PPF with live rate
        ppf_rate = get_ppf_rate()["rate_pct"]
        for inst in instruments:
            if inst["type"] == "PPF":
                inst["typical_return_range"] = f"{ppf_rate}% p.a. (current, EEE)"

    elif asset_class == "gold":
        if timeline_years >= 8:
            # Prefer SGB for tax-exempt maturity gains
            sgb = dict(_GOLD_CATEGORIES["sgb"])
            sgb_details = get_sgb_details()
            issue = sgb_details.get("latest_issue", {})
            if issue:
                sgb["name"] += f" (latest: {issue.get('series', 'check RBI')})"
            instruments = [sgb, dict(_GOLD_CATEGORIES["etf"])]
        else:
            # SGB lock-in makes it unsuitable; Gold ETF preferred
            instruments = [dict(_GOLD_CATEGORIES["etf"])]

    elif asset_class == "reit":
        instruments = list(_REIT_CATEGORIES)

    else:
        raise ValueError(
            f"Unknown asset_class: {asset_class!r}. "
            f"Must be one of: equity, debt, gold, reit"
        )

    # Apply instrument_types filter if provided
    if instrument_types:
        types_lower = {t.lower() for t in instrument_types}
        instruments = [i for i in instruments
                       if i["type"].lower() in types_lower]

    return instruments


def _get_equity_instruments(
    risk_profile: RiskProfile, timeline_years: float
) -> list[Instrument]:
    """
    Build the equity instrument list for the given profile and timeline.

    For Conservative: includes stock category only if timeline > 10yr.
    For Moderate    : includes stock category only if timeline > 7yr.
    For Aggressive  : includes stock category only if timeline > 7yr.
    """
    base = list(_EQUITY_CATEGORIES[risk_profile])

    # Prune individual stock entries if timeline doesn't qualify
    if risk_profile == "Conservative" and timeline_years <= 10:
        base = [i for i in base if "Individual Stocks" not in i["type"]]

    elif risk_profile == "Moderate" and timeline_years <= 7:
        base = [i for i in base if "Individual Stocks" not in i["type"]]

    elif risk_profile == "Aggressive" and timeline_years <= 7:
        base = [i for i in base if "Individual Stocks" not in i["type"]]

    # Optionally enrich with live stock count from IndianAPI
    try:
        if risk_profile in ("Conservative",) and timeline_years > 10:
            stocks = fetch_nifty50_constituents()
            _annotate_stock_count(base, "Large Cap", len(stocks))
        elif risk_profile == "Moderate" and timeline_years > 7:
            stocks = fetch_nifty100_constituents()
            _annotate_stock_count(base, "Large & Mid Cap", len(stocks))
    except Exception:
        pass  # live data is best-effort; static labels are always sufficient

    return base


def _annotate_stock_count(instruments: list[Instrument],
                          category_hint: str, count: int) -> None:
    """Add live constituent count to the stock instrument's name."""
    for inst in instruments:
        if "Individual Stocks" in inst.get("type", ""):
            if count > 0:
                inst["name"] += f" ({count} constituents as of latest data)"
            break

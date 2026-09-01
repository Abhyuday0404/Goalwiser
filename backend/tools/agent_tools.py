"""
backend/tools/agent_tools.py
============================
Deterministic tool functions for all 8 Lakshya agents.
These are pure Python — no LLM, no randomness, no external calls.
Agents bind and call these as LangChain tools via @tool decorator.

Functions:
  score_risk_questionnaire      — Risk Profiling Agent
  calculate_surplus             — Affordability Agent
  aggregate_retirement_assets   — Retirement Aggregation Agent
  check_insurance_adequacy      — Insurance Adequacy Agent
  inflate_target                — Goal Planning Agent (step 1)
  solve_required_return         — Goal Planning Agent (step 2)
  compute_asset_allocation      — Asset Allocation Agent
"""

from __future__ import annotations
import math
from typing import Any
from langchain_core.tools import tool


# ─── 1. Risk Profiling ────────────────────────────────────────────────────────

@tool
def score_risk_questionnaire(
    q1: int, q2: int, q3: int, q4: int,
    q5: int, q6: int, q7: int, q8: int
) -> dict:
    """
    Scores the 8 Section-A risk questionnaire answers (each 1–5).
    Returns average score, risk profile, and inconsistency detection.
    Inconsistency pairs: (Q1,Q6), (Q2,Q8), (Q3,Q7) — flag if diff > 2.
    """
    scores = [q1, q2, q3, q4, q5, q6, q7, q8]
    for i, s in enumerate(scores, 1):
        if not (1 <= s <= 5):
            raise ValueError(f"Q{i} score {s} out of range 1–5")

    average_score = round(sum(scores) / 8, 2)

    # Primary profile from average
    if average_score <= 2.2:
        raw_profile = "Conservative"
    elif average_score <= 3.60:
        raw_profile = "Moderate"
    else:
        raw_profile = "Aggressive"

    # Inconsistency check on pairs
    inconsistent_pairs: list[str] = []
    pair_checks = [("Q1", q1, "Q6", q6), ("Q2", q2, "Q8", q8), ("Q3", q3, "Q7", q7)]
    for name_a, val_a, name_b, val_b in pair_checks:
        if abs(val_a - val_b) > 2:
            inconsistent_pairs.append(f"{name_a}={val_a} vs {name_b}={val_b}")

    # Conservative lean when inconsistencies found
    if inconsistent_pairs:
        profile_order = ["Conservative", "Moderate", "Aggressive"]
        idx = profile_order.index(raw_profile)
        adjusted_profile = profile_order[max(0, idx - 1)]
    else:
        adjusted_profile = raw_profile

    return {
        "raw_scores": scores,
        "average_score": average_score,
        "risk_profile": raw_profile,
        "inconsistent_pairs": inconsistent_pairs,
        "adjusted_profile": adjusted_profile,
    }


# ─── 2. Affordability ─────────────────────────────────────────────────────────

@tool
def calculate_surplus(
    monthly_income: float,
    income_type: str,
    fixed_expenses: float,
    discretionary_expenses: float,
    loans: list,
    liquid_savings: float,
    dependents: int,
) -> dict:
    """
    Calculates the real monthly investable surplus from Section B data.
    Handles emergency fund priority, variable income buffer, and loan EMIs.
    loans: list of {type, outstanding, rate_pct, emi, tenure_months}
    """
    total_emi = sum(float(loan.get("emi", 0)) for loan in loans)
    raw_surplus = monthly_income - fixed_expenses - discretionary_expenses - total_emi

    buffer_applied = income_type.lower() == "variable"
    buffered_surplus = raw_surplus * 0.80 if buffer_applied else raw_surplus

    # Emergency fund: 6 months of fixed expenses
    emergency_fund_target = 6 * fixed_expenses
    emergency_fund_gap = max(0.0, emergency_fund_target - liquid_savings)

    # Monthly contribution to close gap in 12 months, capped at 30% of surplus
    if emergency_fund_gap > 0:
        ideal_monthly = emergency_fund_gap / 12
        emergency_contribution_monthly = min(
            buffered_surplus * 0.30, ideal_monthly
        )
        emergency_contribution_monthly = max(0.0, emergency_contribution_monthly)
    else:
        emergency_contribution_monthly = 0.0

    goal_contribution_monthly = max(
        0.0, buffered_surplus - emergency_contribution_monthly
    )

    return {
        "total_emi": round(total_emi, 2),
        "raw_surplus": round(raw_surplus, 2),
        "buffer_applied": buffer_applied,
        "buffered_surplus": round(buffered_surplus, 2),
        "emergency_fund_target": round(emergency_fund_target, 2),
        "emergency_fund_gap": round(emergency_fund_gap, 2),
        "emergency_contribution_monthly": round(emergency_contribution_monthly, 2),
        "goal_contribution_monthly": round(goal_contribution_monthly, 2),
    }


# ─── 3. Retirement Asset Aggregation ──────────────────────────────────────────

@tool
def aggregate_retirement_assets(
    user_age: int,
    retirement_age: int,
    goal_type: str,
    goal_timeline_years: float,
    epf: dict,
    ppf: dict,
    nps: dict,
    vpf: dict | None = None,
    superannuation: dict | None = None,
    other: dict | None = None,
) -> dict:
    """
    Aggregates EPF/PPF/NPS/VPF/Superannuation into debt and equity corpus buckets.
    NPS equity split uses PFRDA auto-choice lifecycle rule unless active choice given.
    epf: {balance, monthly_employee, monthly_employer}
    ppf: {balance, monthly_contribution}
    nps: {balance, monthly_contribution, mode, equity_pct_if_active}
    vpf: {balance, monthly_contribution} — optional
    superannuation: {balance} — optional
    other: {description, balance} — optional
    """
    # ── NPS equity %
    nps_mode = nps.get("mode", "auto").lower()
    if nps_mode == "active":
        nps_equity_pct = float(nps.get("equity_pct_if_active", 50)) / 100
    else:
        # PFRDA lifecycle auto-choice
        if user_age < 35:
            nps_equity_pct = 0.50
        elif user_age <= 44:
            nps_equity_pct = 0.40
        elif user_age <= 54:
            nps_equity_pct = 0.30
        else:
            nps_equity_pct = 0.20

    nps_balance = float(nps.get("balance", 0))
    nps_monthly = float(nps.get("monthly_contribution", 0))
    nps_equity_balance = nps_balance * nps_equity_pct
    nps_debt_balance = nps_balance * (1 - nps_equity_pct)
    nps_equity_monthly = nps_monthly * nps_equity_pct
    nps_debt_monthly = nps_monthly * (1 - nps_equity_pct)

    # ── All-debt instruments
    epf_balance = float(epf.get("balance", 0))
    epf_employee = float(epf.get("monthly_employee", 0))
    epf_employer = float(epf.get("monthly_employer", 0))

    ppf_balance = float(ppf.get("balance", 0))
    ppf_monthly = float(ppf.get("monthly_contribution", 0))

    vpf_balance = float((vpf or {}).get("balance", 0))
    vpf_monthly = float((vpf or {}).get("monthly_contribution", 0))

    super_balance = float((superannuation or {}).get("balance", 0))
    other_balance = float((other or {}).get("balance", 0))

    existing_debt_corpus = (
        epf_balance + ppf_balance + vpf_balance +
        super_balance + other_balance + nps_debt_balance
    )
    existing_equity_corpus = nps_equity_balance

    existing_monthly_debt_contribution = (
        epf_employee + epf_employer + ppf_monthly + vpf_monthly + nps_debt_monthly
    )
    existing_monthly_equity_contribution = nps_equity_monthly

    return {
        "existing_debt_corpus": round(existing_debt_corpus, 2),
        "existing_equity_corpus": round(existing_equity_corpus, 2),
        "existing_monthly_debt_contribution": round(existing_monthly_debt_contribution, 2),
        "existing_monthly_equity_contribution": round(existing_monthly_equity_contribution, 2),
        "nps_equity_pct_used": round(nps_equity_pct, 2),
        "nps_balance": round(nps_balance, 2),
    }


# ─── 4. Insurance Adequacy ────────────────────────────────────────────────────

@tool
def check_insurance_adequacy(
    has_life_insurance: bool,
    life_sum_assured: float,
    has_health_insurance: bool,
    health_sum_insured: float,
    covers_all_dependents: bool,
    dependents: int,
    monthly_income: float,
) -> dict:
    """
    Checks life and health insurance against Indian practice rule-of-thumb multiples.
    Life cover: base 10x annual income + 1x per dependent (max 15x).
    Health cover: ₹5 lakh per family member (user + dependents).
    """
    annual_income = monthly_income * 12

    life_multiple = min(15, 10 + dependents)
    life_cover_needed = annual_income * life_multiple
    life_sum = life_sum_assured if has_life_insurance else 0.0
    life_cover_adequate = life_sum >= life_cover_needed
    life_gap = max(0.0, life_cover_needed - life_sum)

    # Health: ₹5 lakh per person (user + dependents)
    total_members = 1 + dependents
    health_cover_per_member_needed = 500_000.0  # ₹5 lakh
    health_cover_total_needed = health_cover_per_member_needed * total_members
    health_sum = health_sum_insured if has_health_insurance else 0.0
    health_cover_adequate = (
        has_health_insurance and
        covers_all_dependents and
        health_sum >= health_cover_total_needed
    )
    health_gap = max(0.0, health_cover_total_needed - health_sum)

    return {
        "annual_income": round(annual_income, 2),
        "life_cover_multiple_needed": life_multiple,
        "life_cover_needed": round(life_cover_needed, 2),
        "life_cover_adequate": life_cover_adequate,
        "health_cover_per_member_needed": health_cover_per_member_needed,
        "health_cover_adequate": health_cover_adequate,
        "life_gap": round(life_gap, 2),
        "health_gap": round(health_gap, 2),
    }


# ─── 5. Goal Planning — Step 1: Inflate Targets ───────────────────────────────

@tool
def inflate_targets(
    goals: list,
    inflation_rate: float = 0.06,
    lumpsum_inflows: list = [],
    user_age: int = 30,
    retirement_age: int = 60,
) -> dict:
    """
    Inflates multiple goals individually, computes their future calendar years,
    and returns total inflated target and total net amount needed.
    """
    import datetime
    current_year = datetime.date.today().year

    total_inflated_target = 0.0
    total_net_amount_needed = 0.0
    sum_timeline_weight = 0.0
    goal_results = []

    for goal in goals:
        g_type = goal.get("goal_type", "Financial Goal")
        g_amount = float(goal.get("goal_amount", 0))
        is_fv = goal.get("amount_is_future_value", False)
        t_years = float(goal.get("timeline_years", 0) or 0)
        savings = float(goal.get("existing_goal_savings", 0))
        loan_pct = float(goal.get("loan_financed_pct", 0))
        
        # If goal is retirement, always enforce timeline = retirement_age - user_age
        if "retire" in str(g_type).lower():
            t_years = max(1.0, float(retirement_age - user_age))
            goal_year = current_year + int(round(t_years))
        else:
            if t_years <= 0:
                t_years = 10.0
            goal_year = current_year + int(round(t_years))
        
        if is_fv:
            inflated_target = g_amount
        else:
            inflated_target = g_amount * ((1 + inflation_rate) ** t_years)
            
        loan_offset = g_amount * loan_pct
        net_needed = max(0.0, inflated_target - savings - loan_offset)
        
        total_inflated_target += inflated_target
        total_net_amount_needed += net_needed
        sum_timeline_weight += (net_needed * t_years)
        
        goal_results.append({
            "inflated_target": round(inflated_target, 2),
            "net_amount_needed": round(net_needed, 2),
            "goal_year": goal_year
        })
        
    applicable_lumpsum_total = sum(
        float(inflow.get("amount", 0)) for inflow in lumpsum_inflows
    )
    
    total_net_amount_needed = max(0.0, total_net_amount_needed - applicable_lumpsum_total)
    
    weighted_timeline_years = (sum_timeline_weight / total_net_amount_needed) if total_net_amount_needed > 0 else 10.0

    return {
        "total_inflated_target": round(total_inflated_target, 2),
        "total_net_amount_needed": round(total_net_amount_needed, 2),
        "weighted_timeline_years": round(weighted_timeline_years, 1),
        "applicable_lumpsum_total": round(applicable_lumpsum_total, 2),
        "individual_goals": goal_results,
    }


@tool
def build_yearly_cashflow_schedule(
    goals: list,
    lumpsum_inflows: list,
    inflation_rate: float = 0.06,
    user_age: int = 30,
    retirement_age: int = 60,
    life_expectancy_age: int = 75,
    nps_balance: float = 0.0,
    pension_monthly: float = 0.0,
    monthly_surplus: float = 0.0,
) -> list[dict]:
    """
    Builds a chronological year-by-year cash requirement and liquidity schedule up to age 75.
    Groups goals, lumpsum inflows, and pension payouts by target calendar year.
    Calculates pre-retirement goal accumulation and post-retirement living expense decumulation,
    NPS/Pension withdrawal advice, and cash status (Surplus / Shortfall / Balanced) for every year.
    """
    import datetime
    from typing import Any
    current_year = datetime.date.today().year
    retire_year = current_year + max(0, retirement_age - user_age)
    horizon_age = max(user_age + 1, life_expectancy_age)
    end_year = current_year + max(0, horizon_age - user_age)

    yearly_map: dict[int, dict[str, Any]] = {}

    # Initialize all years from current_year to end_year (Age 75)
    for yr in range(current_year, end_year + 1):
        t_yr = yr - current_year
        yearly_map[yr] = {
            "year": yr,
            "timeline_years": float(t_yr),
            "goals": [],
            "total_today_amount": 0.0,
            "total_inflated_required": 0.0,
            "total_existing_savings": 0.0,
            "total_loan_financed": 0.0,
            "lumpsum_inflows": [],
            "total_lumpsum_inflows": 0.0,
        }

    for goal in goals:
        g_type = goal.get("goal_type", "Financial Goal")
        g_amount = float(goal.get("goal_amount", 0))
        is_fv = goal.get("amount_is_future_value", False)
        t_years = float(goal.get("timeline_years", 0) or 0)
        savings = float(goal.get("existing_goal_savings", 0))
        loan_pct = float(goal.get("loan_financed_pct", 0))

        # If goal is retirement, always enforce timeline = retirement_age - user_age
        if "retire" in str(g_type).lower():
            t_years = max(1.0, float(retirement_age - user_age))
            goal_year = retire_year
        else:
            if t_years <= 0:
                t_years = 1.0
            goal_year = current_year + int(round(t_years))

        if is_fv:
            inflated_amount = g_amount
        else:
            inflated_amount = g_amount * ((1 + inflation_rate) ** t_years)

        loan_amount = g_amount * loan_pct
        net_goal_needed = max(0.0, inflated_amount - savings - loan_amount)

        # Individual SIP required for this specific goal at 10% CAGR
        if net_goal_needed > 0 and t_years > 0:
            n_months = t_years * 12
            r_monthly = 0.10 / 12
            g_sip = net_goal_needed * r_monthly / (((1 + r_monthly) ** n_months - 1) * (1 + r_monthly))
            g_sip = round(g_sip, 2)
        else:
            g_sip = 0.0

        if goal_year not in yearly_map:
            t_yr = max(0, goal_year - current_year)
            yearly_map[goal_year] = {
                "year": goal_year,
                "timeline_years": float(t_yr),
                "goals": [],
                "total_today_amount": 0.0,
                "total_inflated_required": 0.0,
                "total_existing_savings": 0.0,
                "total_loan_financed": 0.0,
                "lumpsum_inflows": [],
                "total_lumpsum_inflows": 0.0,
            }

        yearly_map[goal_year]["goals"].append({
            "goal_type": g_type,
            "today_amount": round(g_amount, 2),
            "inflated_amount": round(inflated_amount, 2),
            "existing_savings": round(savings, 2),
            "loan_financed": round(loan_amount, 2),
            "individual_sip_needed": g_sip,
        })
        yearly_map[goal_year]["total_today_amount"] += g_amount
        yearly_map[goal_year]["total_inflated_required"] += inflated_amount
        yearly_map[goal_year]["total_existing_savings"] += savings
        yearly_map[goal_year]["total_loan_financed"] += loan_amount

    # Map lumpsum inflows
    for inflow in lumpsum_inflows:
        amount = float(inflow.get("amount", 0))
        year = int(inflow.get("expected_year", current_year))
        desc = inflow.get("description", "Future Lumpsum Inflow")

        if year not in yearly_map:
            t_yr = max(0, year - current_year)
            yearly_map[year] = {
                "year": year,
                "timeline_years": float(t_yr),
                "goals": [],
                "total_today_amount": 0.0,
                "total_inflated_required": 0.0,
                "total_existing_savings": 0.0,
                "total_loan_financed": 0.0,
                "lumpsum_inflows": [],
                "total_lumpsum_inflows": 0.0,
            }

        yearly_map[year]["lumpsum_inflows"].append({
            "description": desc,
            "amount": round(amount, 2),
        })
        yearly_map[year]["total_lumpsum_inflows"] += amount

    # Map recurring pension/annuity income starting at retirement up to end_year (Age 75)
    # If explicit pension_monthly isn't provided, estimate default annuity from 40% NPS conversion
    est_annuity_monthly = pension_monthly
    if est_annuity_monthly <= 0 and nps_balance > 0:
        # 40% mandatory annuity at 6% annual yield
        est_annuity_monthly = (nps_balance * 0.40 * 0.06) / 12

    if est_annuity_monthly > 0:
        annual_pension = est_annuity_monthly * 12
        for year in yearly_map.keys():
            if year >= retire_year:
                yearly_map[year]["lumpsum_inflows"].append({
                    "description": "Annual Pension Income (Annuity / NPS Payout)",
                    "amount": round(annual_pension, 2),
                })
                yearly_map[year]["total_lumpsum_inflows"] += annual_pension

    schedule = []
    total_active_sip_needed = 0.0

    for yr in sorted(yearly_map.keys()):
        data = yearly_map[yr]
        client_age = user_age + (yr - current_year)
        inflated_req = data["total_inflated_required"]
        existing_sav = data["total_existing_savings"]
        loan_fin = data["total_loan_financed"]
        inflows = data["total_lumpsum_inflows"]

        net_needed = max(0.0, inflated_req - existing_sav - loan_fin - inflows)
        net_diff = inflows + existing_sav + loan_fin - inflated_req

        # Sum goal SIPs for this year
        yr_sip_sum = sum(g.get("individual_sip_needed", 0) for g in data["goals"])
        total_active_sip_needed += yr_sip_sum

        t_years = data["timeline_years"]
        if yr < retire_year:
            # Pre-retirement phase logic
            if net_needed > 0 and t_years > 0:
                n_months = t_years * 12
                r_monthly = 0.10 / 12
                sip_needed = net_needed * r_monthly / (((1 + r_monthly) ** n_months - 1) * (1 + r_monthly))
                sip_needed = round(sip_needed, 2)
                
                effective_sip = yr_sip_sum if yr_sip_sum > 0 else sip_needed
                if monthly_surplus >= effective_sip:
                    projected_sip_corpus = effective_sip * (((1 + r_monthly) ** n_months - 1) / r_monthly) * (1 + r_monthly)
                    total_available = round(existing_sav + inflows + loan_fin + projected_sip_corpus, 2)
                    coverage_pct = 100.0
                    verdict = f"✅ 100% Feasible via ₹{effective_sip:,.0f}/mo SIP"
                    status = "Surplus"
                else:
                    total_available = round(existing_sav + inflows + loan_fin, 2)
                    coverage_pct = round((total_available / inflated_req * 100), 1) if inflated_req > 0 else 100.0
                    coverage_pct = min(100.0, max(0.0, coverage_pct))
                    verdict = f"Requires ₹{sip_needed:,.0f}/mo SIP"
                    status = "Shortfall"
            elif net_needed <= 0:
                sip_needed = 0.0
                total_available = round(existing_sav + inflows + loan_fin, 2)
                coverage_pct = 100.0
                verdict = "Fully Covered / 100% Feasible"
                status = "Surplus" if net_diff >= 0 else "Balanced"
            else:
                sip_needed = net_needed
                total_available = round(existing_sav + inflows + loan_fin, 2)
                coverage_pct = round((total_available / inflated_req * 100), 1) if inflated_req > 0 else 100.0
                verdict = "Immediate Capital Required"
                status = "Shortfall"
        else:
            # Post-retirement decumulation phase logic
            sip_needed = 0.0
            total_available = round(existing_sav + inflows + loan_fin, 2)
            coverage_pct = 100.0 if inflated_req <= 0 else min(100.0, max(0.0, round(total_available / inflated_req * 100, 1)))
            if inflows > 0 or total_available >= inflated_req:
                verdict = f"🏖️ Retirement Decumulation (Age {client_age}): Income / Annuity Funded"
                status = "Surplus" if inflows >= inflated_req else "Balanced"
            else:
                verdict = f"⚠️ Post-Retirement Shortfall (Age {client_age})"
                status = "Shortfall"

        # PFRDA NPS & Pension withdrawal advice per year — branched on user-chosen strategy
        nps_strategy = data.get("nps_withdrawal_strategy", "default_60_40")
        if yr < retire_year:
            if net_needed > 0 and nps_balance > 0:
                partial_tax_free_max = nps_balance * 0.25
                nps_advice = f"🔒 Hold NPS untouched until Age {retirement_age}. If severe shortfall, PFRDA Section 10(12B) permits 25% tax-free partial withdrawal (up to ₹{partial_tax_free_max:,.0f}) for education/marriage."
            else:
                nps_advice = f"🔒 Keep NPS growing untouched until retirement (Age {retirement_age}) to preserve Sec 80CCD(1B) tax benefits."
        elif yr == retire_year:
            if nps_strategy == "defer_annuity_full":
                nps_advice = (
                    f"📈 Strategy B — NPS Deferral Active (Age {retirement_age}): Corpus stays invested inside NPS "
                    f"and continues compounding at ~8–10% CAGR. PFRDA allows deferral up to age 75. "
                    f"No lump sum or annuity initiated yet. Ensure other income sources cover living expenses."
                )
            elif nps_strategy == "full_annuity":
                nps_advice = (
                    f"🏦 Strategy C — Full Annuity Conversion (Age {retirement_age}): 100% of NPS corpus "
                    f"(\u20b9{nps_balance:,.0f}) converted to a guaranteed life annuity. No lump sum taken. "
                    f"Monthly annuity pension begins — taxable at your applicable income slab rate."
                )
            else:
                # default_60_40
                nps_advice = (
                    f"🎯 Strategy A — PFRDA Default (Age {retirement_age}): Withdraw 60% (\u20b9{nps_balance * 0.6:,.0f}) "
                    f"tax-free lump sum under Sec 10(12A). Remaining 40% (\u20b9{nps_balance * 0.4:,.0f}) mandatorily "
                    f"converted to a monthly life annuity pension."
                )
        else:
            if nps_strategy == "defer_annuity_full":
                nps_advice = f"📈 NPS Deferral Phase (Age {client_age}): Corpus still compounding inside NPS. Review withdrawal/annuity trigger at age 75 maximum."
            elif nps_strategy == "full_annuity":
                nps_advice = f"🏦 Annuity Phase (Age {client_age}): Monthly NPS annuity pension active. Taxable at income slab rate."
            else:
                nps_advice = f"🏖️ Post-Retirement Phase (Age {client_age}): Annuity payout yields monthly pension while remaining corpus compounds safely."

        # Early Retirement Audit ("What if he retires before the goals?")
        is_early_retire_risk = yr > retire_year or (retire_year <= yr and yr < current_year + 10)
        if yr > retire_year:
            early_retire_audit = f"⚠️ Post-Retirement Phase: Salary cash flow ended at Age {retirement_age}. Outflows in {yr} are funded from annuity payouts & retirement corpus buffer."
        else:
            early_retire_audit = f"✅ Active Working Years: Goals funded via monthly salary surplus. If premature retirement occurs before {yr}, 80% of NPS must be annuitized and goal SIPs shifted to liquid reserves."

        # Sequential Goal Cascade Advice
        if data.get("goals") and len(data["goals"]) > 0:
            first_goal = data["goals"][0].get("goal_type", "Target Goal")
            if yr == sorted(yearly_map.keys())[0]:
                cascade_advice = f"🎯 Primary Focus Goal: Allocate ₹{yr_sip_sum:,.0f}/mo SIP to {first_goal} until {yr}."
            else:
                prev_yr = sorted(yearly_map.keys())[0]
                cascade_advice = f"⚡ Sequential SIP Cascade: In {prev_yr}, after Primary Goal is completed, its freed-up SIP automatically cascades into Year {yr} target, accelerating compounding."
        elif inflows > 0:
            cascade_advice = f"💰 Lumpsum Inflow Year: ₹{inflows:,.0f} scheduled in {yr}. Reinvest into post-retirement yield assets."
        elif yr >= retire_year:
            cascade_advice = f"🏖️ Retirement Decumulation Year (Age {client_age}): Maintain 4-star debt/equity balance and draw down structured SWP."
        else:
            cascade_advice = f"📈 Active Compounding Year: Continue structured monthly contributions."

        schedule.append({
            "year": yr,
            "timeline_years": data["timeline_years"],
            "goals": data["goals"],
            "total_today_amount": round(data["total_today_amount"], 2),
            "total_inflated_required": round(inflated_req, 2),
            "total_existing_savings": round(existing_sav, 2),
            "total_loan_financed": round(loan_fin, 2),
            "lumpsum_inflows": data["lumpsum_inflows"],
            "total_lumpsum_inflows": round(inflows, 2),
            "total_available_funds": round(total_available, 2),
            "coverage_pct": coverage_pct,
            "monthly_sip_needed": sip_needed,
            "individual_goals_sip_sum": yr_sip_sum,
            "feasibility_verdict": verdict,
            "nps_advice": nps_advice,
            "early_retire_audit": early_retire_audit,
            "cascade_advice": cascade_advice,
            "net_capital_needed": round(net_needed, 2),
            "net_surplus_or_deficit": round(net_diff, 2),
            "cash_status": status,
        })

    # Compute dynamic Financial Audit Ledger till age 75
    total_roadmap_years = max(1, (end_year - current_year) + 1)
    
    # Effective monthly SIP: use monthly_surplus, or fallback to total active goal SIPs if surplus wasn't passed
    eff_monthly_sip = monthly_surplus if monthly_surplus > 0 else total_active_sip_needed

    full_15yr_ledger = []
    compounded_val = 0.0
    cum_invested = 0.0
    r_monthly_working = 0.102 / 12  # 10.2% CAGR during working years
    r_monthly_retire = 0.065 / 12   # 6.5% CAGR conservative return post-retirement

    for yr_idx in range(total_roadmap_years):
        c_yr = current_year + yr_idx
        c_age = user_age + yr_idx
        is_working = c_yr < retire_year
        monthly_deposit = eff_monthly_sip if is_working else 0.0
        annual_deposit = monthly_deposit * 12.0

        r_m = r_monthly_working if is_working else r_monthly_retire
        for _ in range(12):
            compounded_val = (compounded_val + monthly_deposit) * (1 + r_m)
            cum_invested += monthly_deposit

        yr_goals = yearly_map.get(c_yr, {}).get("goals", [])
        yr_inflows = yearly_map.get(c_yr, {}).get("lumpsum_inflows", [])
        yr_outflow = sum(g.get("inflated_amount", 0) for g in yr_goals)
        yr_inflow_sum = sum(inf.get("amount", 0) for inf in yr_inflows)

        # Lumpsum inflows add to the portfolio
        if yr_inflow_sum > 0:
            compounded_val += yr_inflow_sum

        # Milestone payout assertion and portfolio deduction
        if yr_outflow > 0:
            if yr_outflow > compounded_val:
                print(
                    f"[pipeline audit] Milestone outflow (₹{yr_outflow:,.0f}) exceeds projected portfolio (₹{compounded_val:,.0f}) in year {c_yr}"
                )
            compounded_val = max(0.0, compounded_val - yr_outflow)

        # Build action message — NPS strategy-aware at retirement year
        ledger_nps_strategy = data.get("nps_withdrawal_strategy", "default_60_40") if "data" in dir() else "default_60_40"
        # Retrieve from the schedule data for the retire year if present
        if yearly_map.get(retire_year):
            for _d in yearly_map.values():
                _strat = _d.get("nps_withdrawal_strategy")
                if _strat:
                    ledger_nps_strategy = _strat
                    break

        if yr_outflow > 0 and yr_goals:
            goal_desc = yr_goals[0].get('goal_type', 'Target Goal')
            action = f"🎯 Milestone Outflow: Execute {goal_desc} target payout of ₹{yr_outflow:,.0f}. Reallocate remaining portfolio."
        elif yr_inflow_sum > 0 and yr_inflows:
            inflow_desc = yr_inflows[0].get('description', 'Lumpsum Inflow')
            action = f"💰 Inflow Payout: Receive ₹{yr_inflow_sum:,.0f} ({inflow_desc})."
        elif c_yr == retire_year:
            if ledger_nps_strategy == "defer_annuity_full":
                action = f"📈 Retirement Year (Age {c_age}) — Strategy B: NPS corpus stays invested inside NPS. Full deferral active. No annuity or lump sum initiated. Other income sources fund expenses."
            elif ledger_nps_strategy == "full_annuity":
                action = f"🏦 Retirement Year (Age {c_age}) — Strategy C: 100% NPS corpus converted to guaranteed life annuity. Maximum monthly pension secured. All income taxable at slab rate."
            else:
                action = f"🎉 Retirement Year (Age {c_age}) — Strategy A: Initiate 60% tax-free NPS lump sum (Sec 10(12A)) and convert 40% into annuity pension."
        elif c_yr > retire_year:
            if ledger_nps_strategy == "defer_annuity_full":
                action = f"📈 NPS Deferral Phase (Age {c_age}): Corpus still compounding inside NPS. Review at age 75."
            else:
                action = f"🏖️ Retirement Decumulation (Age {c_age}): Annuity payout active. Portfolio compounded conservatively at 6.5% CAGR."
        else:
            action = f"📈 Compounding Year: Continue monthly SIP of ₹{eff_monthly_sip:,.0f}. Annual 10% rebalancing between equity and debt."

        full_15yr_ledger.append({
            "year": c_yr,
            "client_age": c_age,
            "timeline_years": yr_idx,
            "working_status": "Active" if is_working else "Retired",
            "monthly_sip": round(monthly_deposit, 2),
            "annual_deposit": round(annual_deposit, 2),
            "cumulative_invested": round(cum_invested, 2),
            "projected_portfolio_value": round(compounded_val, 2),
            "goal_outflow": round(yr_outflow, 2),
            "lumpsum_inflow": round(yr_inflow_sum, 2),
            "goals": yr_goals,
            "inflows": yr_inflows,
            "annual_action": action,
        })

    for item in schedule:
        item["full_15yr_ledger"] = full_15yr_ledger

    return schedule


# ─── 6. Goal Planning — Step 2: Solve Required Return ─────────────────────────

@tool
def solve_required_return(
    net_amount_needed: float,
    monthly_contribution: float,
    timeline_years: float,
    existing_corpus_for_goal: float,
    risk_profile: str,
) -> dict:
    """
    Solves for the required nominal annual return (via binary search / FV formula).
    FV formula: FV = P*(1+r)^n + PMT*[((1+r)^n - 1)/r]  where r = monthly rate.
    Returns required_nominal_return, required_real_return (6% inflation), and feasibility.
    """
    INFLATION = 0.06
    MAX_RETURNS = {"Conservative": 0.08, "Moderate": 0.11, "Aggressive": 0.14}
    max_return = MAX_RETURNS.get(risk_profile, 0.11)

    n_months = timeline_years * 12

    def future_value_at_rate(annual_rate: float) -> float:
        if annual_rate < 0.0001:
            return existing_corpus_for_goal + monthly_contribution * n_months
        r = annual_rate / 12
        corpus_fv = existing_corpus_for_goal * ((1 + r) ** n_months)
        sip_fv = monthly_contribution * (((1 + r) ** n_months - 1) / r) * (1 + r)
        return corpus_fv + sip_fv

    if net_amount_needed <= 0:
        return {
            "required_nominal_return": 0.0,
            "required_real_return": -INFLATION,
            "feasible": True,
            "max_realistic_return": max_return,
        }

    # Binary search for required rate within realistic bounds (up to 25% max)
    lo, hi = 0.0, 0.25  # 0% to 25% realistic search bound
    for _ in range(60):
        mid = (lo + hi) / 2
        if future_value_at_rate(mid) >= net_amount_needed:
            hi = mid
        else:
            lo = mid

    required_nominal = round((lo + hi) / 2, 4)
    required_real = round(required_nominal - INFLATION, 4)
    # Feasible only if required return does not exceed realistic maximum for profile (8-14%)
    feasible = required_nominal <= max_return

    return {
        "required_nominal_return": required_nominal,
        "required_real_return": required_real,
        "feasible": feasible,
        "max_realistic_return": max_return,
    }


# ─── 7. Asset Allocation ──────────────────────────────────────────────────────

@tool
def compute_asset_allocation(
    risk_profile: str,
    user_age: int,
    timeline_years: float,
    retirement_cushion_strength: str,
    goal_type: str,
    feasible: bool,
) -> dict:
    """
    Computes debt/equity/gold/REIT allocation using age heuristic,
    risk adjustment, timeline glide path, and automatic diversification.
    All percentages sum to exactly 100.
    """
    # Step 1: Age-based base equity
    base_equity = max(10.0, min(90.0, 100.0 - user_age))

    # Step 2: Risk profile adjustment
    risk_adj = {"Conservative": -20, "Moderate": 0, "Aggressive": 15}
    risk_adjusted = max(10.0, min(90.0, base_equity + risk_adj.get(risk_profile, 0)))

    # Step 3: Glide path factor based on timeline
    if timeline_years > 7:
        glide_factor = 1.0
    elif timeline_years >= 3:
        glide_factor = 0.7
    else:
        glide_factor = 0.4

    equity_after_glide = max(10.0, min(90.0, risk_adjusted * glide_factor))

    # Step 4: Retirement cushion nudge (+5 to equity if strong and not retirement goal)
    cushion_adj_applied = (
        goal_type.lower() != "retirement" and
        retirement_cushion_strength == "strong"
    )
    equity_with_cushion = min(90.0, equity_after_glide + (5 if cushion_adj_applied else 0))

    # Step 5: Gold carve-out (skip for house goal)
    gold_rates = {"Conservative": 8.0, "Moderate": 6.0, "Aggressive": 4.0}
    gold_pct = 0.0 if goal_type.lower() == "house" else gold_rates.get(risk_profile, 6.0)

    # Step 6: REIT carve-out (only Moderate/Aggressive, timeline > 5yr, not house)
    reit_pct = 0.0
    if (
        timeline_years > 5 and
        risk_profile in ("Moderate", "Aggressive") and
        goal_type.lower() not in ("house",)
    ):
        reit_pct = 5.0

    # Step 7: Debt = remainder; equity absorbs gold (40%) and REIT (100%) carve-outs
    gold_from_equity = gold_pct * 0.40
    gold_from_debt = gold_pct * 0.60
    final_equity = max(5.0, equity_with_cushion - gold_from_equity - reit_pct)
    debt_pct = max(0.0, 100.0 - final_equity - gold_pct - reit_pct)

    # Normalize to exactly 100
    total = final_equity + debt_pct + gold_pct + reit_pct
    if abs(total - 100.0) > 0.01:
        debt_pct += (100.0 - total)
        debt_pct = max(0.0, debt_pct)

    return {
        "base_equity_pct": round(base_equity, 1),
        "risk_adjusted_pct": round(risk_adjusted, 1),
        "glide_factor": glide_factor,
        "equity_after_glide": round(equity_after_glide, 1),
        "cushion_adj_applied": cushion_adj_applied,
        "equity_pct": round(final_equity, 1),
        "debt_pct": round(debt_pct, 1),
        "gold_pct": round(gold_pct, 1),
        "reit_pct": round(reit_pct, 1),
        "expected_portfolio_return": round((final_equity * 0.12 + debt_pct * 0.07 + gold_pct * 0.08 + reit_pct * 0.09) / 100, 4),
    }

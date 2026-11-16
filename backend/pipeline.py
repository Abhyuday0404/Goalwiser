"""
backend/pipeline.py
===================
Full LangGraph multi-agent pipeline for GoalWiser (Lakshya).

Execution order:
  Parallel tier (fan-out):
    - risk_profiling_agent
    - affordability_agent
    - retirement_aggregation_agent
    - insurance_adequacy_agent

  Sequential tier (each depends on prior):
    - goal_planning_agent
    - asset_allocation_agent
    - instrument_recommendation_agent
    - explanation_agent

State is a TypedDict shared across all nodes.
"""

from __future__ import annotations

import asyncio
import json
import re
from typing import TypedDict, Annotated, Any

from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import StateGraph, START, END

from backend.llm_config import get_llm, invoke_with_retry
from backend.tools.agent_tools import (
    score_risk_questionnaire,
    calculate_surplus,
    aggregate_retirement_assets,
    check_insurance_adequacy,
    inflate_targets,
    build_yearly_cashflow_schedule,
    solve_required_return,
    compute_asset_allocation,
)
from backend.tools.lookup_instruments import lookup_instruments
from backend.negotiator import build_base, negotiate_goal
from backend.tools.tax_engine import annotate_instruments_with_tax, compute_post_tax_return
from backend.tools.monte_carlo_engine import run_monte_carlo_simulation
from backend.agents import (
    RiskProfilingAgent,
    AffordabilityAgent,
    RetirementAggregationAgent,
    InsuranceAdequacyAgent,
    GoalPlanningAgent,
    AssetAllocationAgent,
    InstrumentRecommendationAgent,
    ExplanationAgent,
)


# ─── State ────────────────────────────────────────────────────────────────────

class PlanState(TypedDict, total=False):
    # Inputs
    section_a: dict
    section_b: dict
    section_c: dict
    section_d: dict
    section_f: dict
    section_g: dict
    assumed_inflation_rate: float
    # Derived inputs (extracted from sections for convenience)
    user_age: int
    retirement_age: int
    goal_type: str
    goal_timeline_years: float
    # ── Retirement phase flag ──────────────────────────────────────────────────
    # True when the person is already post-retirement from a salaried job
    # (age >= 60 AND income_type was 'fixed'). In this mode, no new SIP
    # contributions are expected — planning switches to corpus decumulation.
    is_post_job_retired: bool
    # Risk Profiling outputs
    risk_score: float
    risk_profile: str
    inconsistencies_found: bool
    inconsistency_notes: str | None
    risk_rationale: str
    # Affordability outputs
    monthly_surplus: float
    buffer_applied: bool
    emergency_fund_status: str
    emergency_gap_amount: float
    emergency_contribution_monthly: float
    goal_contribution_monthly: float
    affordability_rationale: str
    # Retirement Aggregation outputs
    existing_debt_corpus: float
    existing_equity_corpus: float
    existing_monthly_debt_contribution: float
    existing_monthly_equity_contribution: float
    nps_treatment: dict
    nps_withdrawal_strategy: str   # 'default_60_40' | 'defer_annuity_full' | 'full_annuity'
    retirement_cushion_strength: str
    retirement_rationale: str
    counts_toward_current_goal: bool
    # Insurance outputs
    life_cover_adequate: bool
    health_cover_adequate: bool
    coverage_gap_notes: str | None
    # Goal Planning outputs
    inflated_target: float
    net_amount_needed: float
    required_nominal_return: float
    required_real_return: float
    feasible: bool
    weighted_timeline_years: float
    goal_existing_corpus: float
    negotiation: dict          # Goal Negotiator output (only when plan was infeasible)
    alternatives: list
    yearly_cashflow_schedule: list
    goal_rationale: str
    # Asset Allocation outputs
    equity_pct: float
    debt_pct: float
    gold_pct: float
    reit_pct: float
    expected_portfolio_return: float
    glide_factor_applied: float
    cushion_adjustment_applied: bool
    allocation_rationale: str
    # Instrument Recommendation outputs
    equity_instruments: list
    debt_instruments: list
    gold_instruments: list
    reit_instruments: list
    instrument_rationale: str
    # Tax information per instrument (added by instrument_recommendation_node)
    tax_summary: dict          # High-level tax summary keyed by asset class
    # Monte Carlo Stress Testing outputs
    monte_carlo_results: dict  # Percentile cones, success probability, VaR
    # Final output
    final_report: str
    # Error tracking
    errors: dict


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _extract_json(text: str) -> dict:
    """Extract the first JSON object from model output (handles preamble/fences)."""
    # Try direct parse first
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass
    # Try stripping markdown fences
    cleaned = re.sub(r"```(?:json)?", "", text, flags=re.IGNORECASE).strip().strip("```").strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass
    # Find first { ... } block
    match = re.search(r"\{[\s\S]*\}", text)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    raise ValueError(f"Could not extract JSON from model output: {text[:300]}")


async def _call_agent_with_tools(
    system_prompt: str,
    user_message: str,
    tools: list,
    llm,
    max_retries: int = 3,
) -> str:
    """
    Invoke an agent with tools in a ReAct-style loop.
    Returns the final text response from the model.
    """
    llm_with_tools = llm.bind_tools(tools) if tools else llm
    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_message),
    ]

    for attempt in range(max_retries):
        try:
            response = await llm_with_tools.ainvoke(messages)
            messages.append(response)

            # Execute any tool calls
            if hasattr(response, "tool_calls") and response.tool_calls:
                from langchain_core.messages import ToolMessage
                tool_map = {t.name: t for t in tools}
                for tc in response.tool_calls:
                    tool_fn = tool_map.get(tc["name"])
                    if tool_fn:
                        try:
                            tool_result = tool_fn.invoke(tc["args"])
                            tool_result_str = json.dumps(tool_result) if not isinstance(tool_result, str) else tool_result
                        except Exception as e:
                            tool_result_str = json.dumps({"error": str(e)})
                        messages.append(ToolMessage(
                            content=tool_result_str,
                            tool_call_id=tc["id"],
                        ))
                # Get final response after tool calls
                final = await llm_with_tools.ainvoke(messages)
                return final.content

            return response.content

        except Exception as e:
            if attempt == max_retries - 1:
                raise
            await asyncio.sleep(1.0 * (attempt + 1))

    raise RuntimeError("Agent failed after all retries")


def _primary_goal_horizon(state: PlanState) -> tuple[float, str]:
    """
    (timeline_years, goal_type) used by allocation / retirement logic.

    SectionD carries a `goals` list and no top-level `timeline_years`, so reading
    `section_d["timeline_years"]` silently fell back to 10 for every client.
    Prefer the solver's cash-weighted horizon; otherwise use the first goal.
    """
    sd = state.get("section_d", {})
    goals = sd.get("goals") or []
    first = goals[0] if goals else sd
    goal_type = str(first.get("goal_type", sd.get("goal_type", "general")))
    timeline = state.get("weighted_timeline_years") or first.get("timeline_years") or sd.get("timeline_years") or 10
    return float(timeline), goal_type


# ─── Agent Nodes (Fast Hybrid Execution) ──────────────────────────────────────

async def risk_node(state: PlanState) -> PlanState:
    """Risk Profiling Node — evaluates risk questionnaire answers deterministically."""
    sa = state["section_a"]
    result = score_risk_questionnaire.invoke({
        "q1": sa.get("q1", 3), "q2": sa.get("q2", 3), "q3": sa.get("q3", 3), "q4": sa.get("q4", 3),
        "q5": sa.get("q5", 3), "q6": sa.get("q6", 3), "q7": sa.get("q7", 3), "q8": sa.get("q8", 3)
    })
    profile = result["adjusted_profile"]
    inconsistencies = result.get("inconsistent_pairs", [])
    return {
        "risk_score": result["average_score"],
        "risk_profile": profile,
        "inconsistencies_found": bool(inconsistencies),
        "inconsistency_notes": "; ".join(inconsistencies) if inconsistencies else None,
        "risk_rationale": f"Calculated risk score of {result['average_score']:.2f}/5.0 indicates a {profile} risk profile.",
    }


async def affordability_node(state: PlanState) -> PlanState:
    """Affordability Node — calculates monthly investable surplus and emergency fund status.
    
    Special case: If the user is already retired from a salaried job (age >= 60 AND
    income_type was 'fixed'), their 'monthly_income' is pension/corpus withdrawal, not
    a salary. No new SIP contributions are expected. We set goal_contribution_monthly = 0
    and flag is_post_job_retired = True so downstream nodes switch to decumulation logic.
    """
    sb = state["section_b"]
    user_age = int(sb.get("age", 30))
    income_type = sb.get("income_type", "fixed")

    # Detect post-job retirement: salaried person who has crossed retirement age
    # In India, govt/PSU/most corporate employees retire at 60. If they are 60+ and
    # were on a fixed salary, they are no longer receiving an employment salary.
    is_post_job_retired = (user_age >= 60 and income_type == "fixed")

    result = calculate_surplus.invoke({
        "monthly_income": sb.get("monthly_income", 0),
        "income_type": sb.get("income_type", "fixed"),
        "fixed_expenses": sb.get("fixed_expenses", 0),
        "discretionary_expenses": sb.get("discretionary_expenses", 0),
        "loans": sb.get("loans", []),
        "liquid_savings": sb.get("liquid_savings", 0),
        "dependents": sb.get("dependents", 0),
    })
    gap = result["emergency_fund_gap"]
    target = result["emergency_fund_target"]
    if gap == 0:
        ef_status = "adequate"
    elif gap < target / 2:
        ef_status = "partial"
    else:
        ef_status = "critical"

    # If post-job retired: they will NOT be making fresh SIP contributions from salary.
    # Their corpus is already built; planning is now about managing/drawing it down.
    goal_contribution_monthly = 0.0 if is_post_job_retired else result["goal_contribution_monthly"]

    if is_post_job_retired:
        affordability_note = (
            f"⚠️ Post-Retirement Phase Detected (Age {user_age}, Former Salaried): "
            f"Monthly income of ₹{sb.get('monthly_income', 0):,.0f} represents pension/corpus withdrawal, not employment salary. "
            f"No fresh SIP contributions are expected. Planning switches to corpus preservation & systematic withdrawal (SWP). "
            f"Monthly living expenses: ₹{result['buffered_surplus']:,.0f} surplus from existing income/corpus."
        )
    else:
        affordability_note = (
            f"Monthly surplus after expenses & debt EMIs: ₹{result['buffered_surplus']:,.0f}. "
            f"Monthly goal allocation: ₹{result['goal_contribution_monthly']:,.0f}."
        )

    return {
        "is_post_job_retired": is_post_job_retired,
        "monthly_surplus": result["buffered_surplus"],
        "buffer_applied": result["buffer_applied"],
        "emergency_fund_status": ef_status,
        "emergency_gap_amount": result["emergency_fund_gap"],
        "emergency_contribution_monthly": result["emergency_contribution_monthly"],
        "goal_contribution_monthly": goal_contribution_monthly,
        "affordability_rationale": affordability_note,
    }


async def retirement_node(state: PlanState) -> PlanState:
    """Retirement Asset Aggregation Node — sums retirement holdings & analyzes NPS lock-in."""
    sc = state.get("section_c", {})
    sb = state.get("section_b", {})
    sd = state.get("section_d", {})

    # Read user's NPS withdrawal preference (defaults to PFRDA standard)
    nps_strategy = sc.get("nps_withdrawal_strategy", "default_60_40")

    result = aggregate_retirement_assets.invoke({
        "user_age": sb.get("age", 30),
        "retirement_age": sb.get("retirement_age", 60),
        "goal_type": sd.get("goal_type", "general"),
        "goal_timeline_years": _primary_goal_horizon(state)[0],
        "epf": sc.get("epf", {"balance": 0, "monthly_employee": 0, "monthly_employer": 0}),
        "ppf": sc.get("ppf", {"balance": 0, "monthly_contribution": 0}),
        "nps": sc.get("nps", {"balance": 0, "monthly_contribution": 0, "mode": "auto", "equity_pct_if_active": 50}),
        "vpf": sc.get("vpf"),
        "superannuation": sc.get("superannuation"),
        "other": sc.get("other"),
    })
    total = result["existing_debt_corpus"] + result["existing_equity_corpus"]
    cushion = "strong" if total >= 2_500_000 else ("moderate" if total >= 500_000 else "weak")

    # Check if NPS counts toward goal
    goals_list = sd.get("goals", [])
    primary_goal = goals_list[0].get("goal_type", "general").lower() if goals_list else "general"
    years_to_ret = sb.get("retirement_age", 60) - sb.get("age", 30)

    # ── Strategy-specific NPS action and corpus inclusion ──────────────────
    nps_balance = result["nps_balance"]
    if nps_strategy == "defer_annuity_full":
        # Full corpus deferred — keeps compounding inside NPS after retirement
        nps_action = "defer_full_corpus"
        count = True   # counts as a long-term corpus, just deferred
        nps_rationale = (
            f"Strategy B selected: Full NPS corpus (₹{nps_balance:,.0f}) will be deferred and allowed to "
            f"compound inside NPS until up to age 75 (PFRDA deferral rules). "
            f"No lump sum or annuity at retirement. Best suited when other income sources cover post-retirement expenses."
        )
    elif nps_strategy == "full_annuity":
        # 100% converted to annuity at retirement — no lump sum received
        nps_action = "full_annuity_conversion"
        count = False  # Does not contribute to investable lump sum corpus
        nps_rationale = (
            f"Strategy C selected: 100% of NPS corpus (₹{nps_balance:,.0f}) will be converted to a "
            f"guaranteed life annuity at retirement. Monthly pension income maximised, but no lump sum available "
            f"for goal funding. Annuity income is taxable at slab rate."
        )
    else:  # default_60_40 (PFRDA default)
        nps_action = "grow_untouched" if ("retire" in primary_goal or _primary_goal_horizon(state)[0] >= years_to_ret) else "avoid_unless_shortfall"
        count = "retire" in primary_goal or _primary_goal_horizon(state)[0] >= years_to_ret
        nps_rationale = (
            f"Strategy A (PFRDA Default): At retirement, 60% of corpus (₹{nps_balance * 0.6:,.0f}) is "
            f"withdrawn tax-free (Sec 10(12A)). Remaining 40% (₹{nps_balance * 0.4:,.0f}) mandatorily "
            f"converted to a life annuity pension."
        )

    nps_t = {
        "action": nps_action,
        "strategy": nps_strategy,
        "count_toward_goal": count,
        "rationale": nps_rationale,
        "nps_balance": nps_balance,
    }
    return {
        "existing_debt_corpus": result["existing_debt_corpus"],
        "existing_equity_corpus": result["existing_equity_corpus"],
        "existing_monthly_debt_contribution": result["existing_monthly_debt_contribution"],
        "existing_monthly_equity_contribution": result["existing_monthly_equity_contribution"],
        "nps_treatment": nps_t,
        "nps_withdrawal_strategy": nps_strategy,
        "counts_toward_current_goal": count,
        "retirement_cushion_strength": cushion,
        "retirement_rationale": f"Total existing long-term corpus: ₹{total:,.0f} ({cushion} cushion). NPS Strategy: {nps_strategy}.",
    }


async def insurance_node(state: PlanState) -> PlanState:
    """Insurance Adequacy Node — checks life and health insurance coverage."""
    sf = state.get("section_f", {})
    sb = state.get("section_b", {})
    
    result = check_insurance_adequacy.invoke({
        "has_life_insurance": sf.get("has_life_insurance", False),
        "life_sum_assured": sf.get("life_sum_assured", 0),
        "has_health_insurance": sf.get("has_health_insurance", False),
        "health_sum_insured": sf.get("health_sum_insured", 0),
        "covers_all_dependents": sf.get("covers_all_dependents", False),
        "dependents": sb.get("dependents", 0),
        "monthly_income": sb.get("monthly_income", 0),
    })
    notes = None
    if not result["life_cover_adequate"] or not result["health_cover_adequate"]:
        parts = []
        if not result["life_cover_adequate"]:
            parts.append(f"Life cover gap: ₹{result['life_gap']:,.0f} (recommended ₹{result['life_cover_needed']:,.0f}).")
        if not result["health_cover_adequate"]:
            parts.append(f"Health cover gap: ₹{result['health_gap']:,.0f}.")
        notes = " ".join(parts)
        
    return {
        "life_cover_adequate": result["life_cover_adequate"],
        "health_cover_adequate": result["health_cover_adequate"],
        "coverage_gap_notes": notes,
    }


async def goal_planning_node(state: PlanState) -> PlanState:
    """Goal Planning Node — projects inflation targets and required rate of return."""
    sd = state.get("section_d", {})
    sg = state.get("section_g", {})
    inflation = state.get("assumed_inflation_rate", 0.06)

    nps_t = state.get("nps_treatment", {})
    debt_c = state.get("existing_debt_corpus", 0)
    equity_c = state.get("existing_equity_corpus", 0)
    existing_corpus = (debt_c + equity_c) if nps_t.get("count_toward_goal", False) else (debt_c + equity_c * 0.5)

    goals_list = sd.get("goals", [])
    if not goals_list:
        goals_list = [sd]

    sb = state.get("section_b", {})
    sc = state.get("section_c", {})
    user_age = sb.get("age", 30)
    retire_age = sb.get("retirement_age", 60)
    nps_bal = sc.get("nps", {}).get("balance", 0) if sc.get("has_nps", False) else 0

    inflows = sg.get("lumpsum_inflows", [])
    it_result = inflate_targets.invoke({
        "goals": goals_list,
        "inflation_rate": inflation,
        "lumpsum_inflows": inflows,
        "user_age": user_age,
        "retirement_age": retire_age,
    })

    is_post_job_retired = state.get("is_post_job_retired", False)
    effective_retire_age = user_age if is_post_job_retired else retire_age
    effective_gcm = 0.0 if is_post_job_retired else state.get("goal_contribution_monthly", 0)

    schedule_result = build_yearly_cashflow_schedule.invoke({
        "goals": goals_list,
        "lumpsum_inflows": inflows,
        "inflation_rate": inflation,
        "user_age": user_age,
        "retirement_age": effective_retire_age,
        "life_expectancy_age": 75,
        "nps_balance": nps_bal,
        "monthly_surplus": effective_gcm,
    })

    sr_result = solve_required_return.invoke({
        "net_amount_needed": it_result["total_net_amount_needed"],
        "monthly_contribution": state.get("goal_contribution_monthly", 0),
        "timeline_years": it_result["weighted_timeline_years"],
        "existing_corpus_for_goal": existing_corpus,
        "risk_profile": state.get("risk_profile", "Moderate"),
    })
    
    # Feasible -> nothing to negotiate. Infeasible -> the Goal Negotiator node fills
    # `alternatives` with solver-computed options (see goal_negotiation_node).
    alts = [
        {"type": "extended_timeline", "extra_years": None, "new_timeline_years": None, "description": "Plan is currently feasible."},
        {"type": "reduced_goal", "reduced_amount": None, "reduction_pct": None, "description": "No reduction needed."},
        {"type": "increased_contribution", "additional_monthly": None, "new_monthly_total": None, "description": "Current contribution meets target."},
    ] if sr_result["feasible"] else []

    return {
        "inflated_target": it_result["total_inflated_target"],
        "net_amount_needed": it_result["total_net_amount_needed"],
        "required_nominal_return": sr_result["required_nominal_return"],
        "required_real_return": sr_result["required_real_return"],
        "feasible": sr_result["feasible"],
        "weighted_timeline_years": it_result["weighted_timeline_years"],
        "goal_existing_corpus": existing_corpus,
        "alternatives": alts,
        "yearly_cashflow_schedule": schedule_result,
        "goal_rationale": (
            f"Total future target: ₹{it_result['total_inflated_target']:,.0f}. "
            f"Required nominal return: {sr_result['required_nominal_return']*100:.1f}%. "
            f"Status: {'Feasible' if sr_result['feasible'] else 'Adjustment Recommended'}."
        ),
    }


async def goal_negotiation_node(state: PlanState) -> PlanState:
    """
    Goal Negotiator - runs only for infeasible plans (conditional edge).

    An LLM agent explores delay / reduce / save-more combinations through a
    solver tool; code enforces the limits and picks the result. Falls back to a
    deterministic search if the LLM is unavailable. See backend/negotiator.py.
    """
    sb = state.get("section_b", {})
    base = build_base(
        net_amount_needed=state.get("net_amount_needed", 0.0),
        timeline_years=state.get("weighted_timeline_years", 10.0),
        monthly_contribution=state.get("goal_contribution_monthly", 0.0),
        existing_corpus=state.get("goal_existing_corpus", 0.0),
        risk_profile=state.get("risk_profile", "Moderate"),
        inflation_rate=state.get("assumed_inflation_rate", 0.06),
        discretionary_expenses=sb.get("discretionary_expenses", 0.0),
    )
    try:
        llm = get_llm()
    except Exception:
        llm = None
    result = await negotiate_goal(base, state.get("inflated_target", 0.0), llm=llm)
    return {
        "negotiation": {k: v for k, v in result.items() if k != "alternatives"},
        "alternatives": result["alternatives"],
    }


def route_after_goal_planning(state: PlanState) -> str:
    """Conditional edge: only infeasible plans go through the Goal Negotiator."""
    return "asset_allocation" if state.get("feasible", True) else "goal_negotiation"


async def asset_allocation_node(state: PlanState) -> PlanState:
    """Asset Allocation Node — determines optimal asset distribution and runs Monte Carlo simulation."""
    sb = state.get("section_b", {})
    sd = state.get("section_d", {})
    
    horizon_years, primary_goal_type = _primary_goal_horizon(state)
    result = compute_asset_allocation.invoke({
        "risk_profile": state.get("risk_profile", "Moderate"),
        "user_age": sb.get("age", 30),
        "timeline_years": horizon_years,
        "retirement_cushion_strength": state.get("retirement_cushion_strength", "moderate"),
        "goal_type": primary_goal_type,
        "feasible": state.get("feasible", True),
    })

    # Run Monte Carlo Simulation across 1,000 randomized market paths
    is_post_job_retired = state.get("is_post_job_retired", False)
    gcm = float(state.get("goal_contribution_monthly") or state.get("monthly_surplus") or 0.0)
    # Post-job retired: no new SIP contributions — corpus compounds & decumulates only
    if is_post_job_retired:
        gcm = 0.0
    current_savings = float(state.get("existing_debt_corpus", 0) + state.get("existing_equity_corpus", 0))
    inflated_target = float(state.get("inflated_target", 0))
    timeline = int(round(horizon_years))
    user_age = int(sb.get("age", 30))
    retire_age = int(sb.get("retirement_age", 60))
    # If already retired, Monte Carlo starts with zero working months (all corpus, no new SIP)
    effective_retire_age = user_age if is_post_job_retired else retire_age
    sched = state.get("yearly_cashflow_schedule", [])

    mc_results = run_monte_carlo_simulation(
        monthly_sip=gcm,
        current_savings=current_savings,
        equity_pct=result["equity_pct"],
        debt_pct=result["debt_pct"],
        gold_pct=result["gold_pct"],
        reit_pct=result["reit_pct"],
        user_age=user_age,
        retirement_age=effective_retire_age,
        target_inflated_goal=inflated_target,
        timeline_years=timeline,
        milestone_schedule=sched,
        num_simulations=1000,
    )
    
    return {
        "equity_pct": result["equity_pct"],
        "debt_pct": result["debt_pct"],
        "gold_pct": result["gold_pct"],
        "reit_pct": result["reit_pct"],
        "expected_portfolio_return": result.get("expected_portfolio_return", 0.10),
        "glide_factor_applied": result["glide_factor"],
        "cushion_adjustment_applied": result["cushion_adj_applied"],
        "allocation_rationale": (
            f"Target Allocation: {result['equity_pct']}% Equity, {result['debt_pct']}% Debt, "
            f"{result['gold_pct']}% Gold, {result['reit_pct']}% REITs."
        ),
        "monte_carlo_results": mc_results,
    }


async def instrument_recommendation_node(state: PlanState) -> PlanState:
    """Instrument Recommendation Node — assigns specific investment instruments strictly derived from monthly surplus.
    
    Each instrument dict is annotated with a `tax_info` block (deterministic, Budget 2024-2026 rules)
    and a `post_tax_return_info` block estimating the after-tax effective return.
    """
    sd = state.get("section_d", {})
    gcm = float(state.get("goal_contribution_monthly") or state.get("monthly_surplus") or 0.0)
    profile = state.get("risk_profile", "Moderate")
    timeline = _primary_goal_horizon(state)[0]

    eq_pct = float(state.get("equity_pct", 60.0))
    debt_pct = float(state.get("debt_pct", 30.0))
    gold_pct = float(state.get("gold_pct", 6.0))
    reit_pct = float(state.get("reit_pct", 4.0))
    expected_portfolio_return = float(state.get("expected_portfolio_return", 0.10))

    # Per-asset-class expected returns (used for post-tax estimate)
    # Derived from asset allocation weighted return assumptions
    eq_return_pct  = 12.0
    debt_return_pct = 7.0
    gold_return_pct = 8.0
    reit_return_pct = 9.0

    eq_amt = round(gcm * eq_pct / 100.0, 2)
    debt_amt = round(gcm * debt_pct / 100.0, 2)
    gold_amt = round(gcm * gold_pct / 100.0, 2)
    reit_amt = round(gcm * reit_pct / 100.0, 2)

    # Reconcile rounding to ensure exact sum equals gcm
    diff = round(gcm - (eq_amt + debt_amt + gold_amt + reit_amt), 2)
    if diff != 0:
        eq_amt = round(eq_amt + diff, 2)

    # ── Build base instrument lists ──
    if profile == "Conservative":
        equity_instruments_raw = [
            {"name": "Nifty 50 Index Fund", "type": "Large Cap Index Fund", "monthly_amount": eq_amt,
             "expected_return_pct": eq_return_pct},
        ]
    elif profile == "Moderate":
        eq_1 = round(eq_amt * 0.60, 2)
        eq_2 = round(eq_amt - eq_1, 2)
        equity_instruments_raw = [
            {"name": "Nifty 50 Index Fund", "type": "Large Cap Index Fund", "monthly_amount": eq_1,
             "expected_return_pct": eq_return_pct},
            {"name": "Flexi Cap Equity Fund", "type": "Diversified Equity Fund", "monthly_amount": eq_2,
             "expected_return_pct": eq_return_pct},
        ]
    else:
        eq_1 = round(eq_amt * 0.60, 2)
        eq_2 = round(eq_amt - eq_1, 2)
        equity_instruments_raw = [
            {"name": "Flexi Cap / Large & Mid Cap Fund", "type": "Growth Equity Fund", "monthly_amount": eq_1,
             "expected_return_pct": eq_return_pct},
            {"name": "Mid Cap / Thematic Opportunity Fund", "type": "High Growth Equity Fund", "monthly_amount": eq_2,
             "expected_return_pct": eq_return_pct},
        ]

    debt_1 = round(debt_amt * 0.70, 2)
    debt_2 = round(debt_amt - debt_1, 2)
    debt_instruments_raw = [
        {"name": "Corporate Bond / Banking & PSU Fund" if timeline >= 3 else "Low Duration / Liquid Fund",
         "type": "Debt Mutual Fund", "monthly_amount": debt_1, "expected_return_pct": debt_return_pct},
        {"name": "High Yield Bank Fixed Deposit / Target Maturity Fund",
         "type": "Fixed Income", "monthly_amount": debt_2, "expected_return_pct": debt_return_pct},
    ]

    gold_name = "Sovereign Gold Bonds (SGB)" if timeline >= 6 else "Gold ETF / Gold Savings Fund"
    gold_class = "sgb" if timeline >= 6 else "gold_etf"
    gold_instruments_raw = [
        {"name": gold_name, "type": "Precious Metals", "monthly_amount": gold_amt,
         "expected_return_pct": gold_return_pct},
    ]

    reit_instruments_raw = (
        [{"name": "Public Indian REITs (Embassy / Nexus / Mindspace)",
          "type": "Real Estate Investment Trust", "monthly_amount": reit_amt,
          "expected_return_pct": reit_return_pct}]
        if reit_amt > 0 else []
    )

    # ── Annotate each instrument list with tax_info and post_tax_return_info ──
    equity_instruments = annotate_instruments_with_tax(equity_instruments_raw, asset_class_override="equity")
    debt_instruments   = annotate_instruments_with_tax(debt_instruments_raw,   asset_class_override="debt")
    # Gold: SGB vs Gold ETF have different tax classes — annotate without override (name-based resolution)
    gold_instruments   = annotate_instruments_with_tax(gold_instruments_raw)
    reit_instruments   = annotate_instruments_with_tax(reit_instruments_raw,   asset_class_override="reit")

    # Attach post-tax return estimate to each annotated instrument
    def _with_post_tax(instruments: list[dict], asset_class: str) -> list[dict]:
        result = []
        for inst in instruments:
            resolved_class = inst["tax_info"].get("asset_class", asset_class)
            inst["post_tax_return_info"] = compute_post_tax_return(
                pre_tax_return_pct=inst.get("expected_return_pct", 10.0),
                asset_class=resolved_class,
                income_tax_slab_pct=30.0,   # Assume 30% slab (conservative, advisable for planning)
                holding_years=timeline,
            )
            result.append(inst)
        return result

    equity_instruments = _with_post_tax(equity_instruments, "equity")
    debt_instruments   = _with_post_tax(debt_instruments,   "debt")
    gold_instruments   = _with_post_tax(gold_instruments,   gold_class)
    reit_instruments   = _with_post_tax(reit_instruments,   "reit")

    # ── High-level tax summary for the state (used by explanation_node / frontend) ──
    tax_summary = {
        "equity": {
            "stcg": "20% (if sold within 12 months)",
            "ltcg": "12.5% on gains above ₹1.25L/yr (after 12 months)",
            "efficiency": "High — use Growth option, not IDCW",
        },
        "debt": {
            "stcg": "Slab rate (0%–30%) — all holding periods",
            "ltcg": "Slab rate (0%–30%) — no LTCG benefit post Apr 2023",
            "efficiency": "Low — same as FD; prefer PPF/NPS for long-term debt",
        },
        "gold": {
            "sgb_maturity": "100% Tax-Free (original subscriber, 8-yr RBI maturity, Sec 47(viic))",
            "gold_etf_ltcg": "12.5% after 24 months (no indexation)",
            "gold_etf_stcg": "Slab rate within 24 months",
            "efficiency": "Very High (SGB) / Medium (ETF)",
        },
        "reit": {
            "stcg": "20% (within 12 months, Budget 2024 reduced from 36 months)",
            "ltcg": "12.5% after 12 months",
            "distributions": "Interest & Rental at slab; Dividends conditionally exempt; Return of Capital reduces cost basis",
            "tds": "10% TDS under Sec 194LBA on taxable distributions — claim credit in ITR",
            "efficiency": "Medium",
        },
        "regime": "Finance Act 2024 & 2026 — Rationalized Capital Gains Regime (effective July 23, 2024)",
        "disclaimer": (
            "Tax calculations are estimates based on the 30% marginal slab. "
            "Actual liability depends on the investor's total income, applicable deductions, and ITR filing. "
            "Consult a SEBI-registered tax advisor before executing investments."
        ),
    }

    return {
        "equity_instruments": equity_instruments,
        "debt_instruments": debt_instruments,
        "gold_instruments": gold_instruments,
        "reit_instruments": reit_instruments,
        "instrument_rationale": "Instruments chosen based on liquidity requirements, risk tolerance, and time horizon.",
        "tax_summary": tax_summary,
    }


async def explanation_node(state: PlanState) -> PlanState:
    """Explanation Node — synthesizes the full personalized strategy report using Ollama LLM."""
    sd = state.get("section_d", {})
    sb = state.get("section_b", {})
    is_post_job_retired = state.get("is_post_job_retired", False)
    gcm = float(state.get("goal_contribution_monthly") or 0.0)
    if is_post_job_retired:
        gcm = 0.0  # No fresh SIP — corpus decumulation mode
    eq = state.get("equity_pct", 60)
    dt = state.get("debt_pct", 30)
    gd = state.get("gold_pct", 6)
    re = state.get("reit_pct", 4)
    feasible = state.get("feasible", True)

    retirement_phase_note = ""
    if is_post_job_retired:
        retirement_phase_note = (
            f"\n⚠️ POST-RETIREMENT PHASE: Client is {sb.get('age', 60)} years old, formerly salaried. "
            f"No new salary/SIP contributions expected. Strategy shifts to corpus preservation, "
            f"systematic withdrawal (SWP), and income generation from existing assets."
        )

    prompt_context = f"""
Please generate a comprehensive, highly personalized Fiduciary Wealth Blueprint based on the following verified client data:
{retirement_phase_note}

## 1. Client & Risk Temperament
- Age: {sb.get('age', 30)} {'(POST-RETIREMENT — formerly salaried)' if is_post_job_retired else f'(Target Retirement Age: {sb.get("retirement_age", 60)})'}
- Behavioral Risk Profile: {state.get('risk_profile', 'Moderate')} (Calculated Score: {state.get('risk_score', 3.0):.2f}/5.0)
- Inconsistencies Flagged: {state.get('inconsistencies_found', False)} ({state.get('inconsistency_notes') or 'None'})
- Risk Rationale: {state.get('risk_rationale', '')}

## 2. Cash Flow & Affordability
- Monthly Income (Pension/Withdrawal): ₹{state.get('monthly_surplus', 0):,.0f}
- Emergency Fund Status: {state.get('emergency_fund_status', 'adequate')} (Monthly allocation: ₹{state.get('emergency_contribution_monthly', 0):,.0f})
- {'Monthly SWP / Drawdown (no new SIPs)' if is_post_job_retired else 'Monthly Dedicated Goal SIP'}: ₹{gcm:,.0f}
- Affordability Notes: {state.get('affordability_rationale', '')}

## 3. Insurance & Protection Net
- Life Cover Adequate: {state.get('life_cover_adequate', True)}
- Health Cover Adequate: {state.get('health_cover_adequate', True)}
- Protection Gap Summary: {state.get('coverage_gap_notes') or 'Sufficient coverage in place'}

## 4. Milestone Feasibility
- Inflation-Adjusted Target: ₹{state.get('inflated_target', 0):,.0f} (at 6% CPI)
- Required Nominal Return: {state.get('required_nominal_return', 0.10)*100:.1f}% p.a.
- Feasibility Verdict: {'Feasible & On Track' if feasible else 'Shortfall / Adjustment Required'}
- Alternatives: {json.dumps(state.get('alternatives', []))}

## 5. Strategic Asset Mix & Instruments
- Equity: {eq}% (₹{gcm * eq / 100:,.0f}/mo)
- Debt: {dt}% (₹{gcm * dt / 100:,.0f}/mo)
- Gold: {gd}% (₹{gcm * gd / 100:,.0f}/mo)
- REITs: {re}% (₹{gcm * re / 100:,.0f}/mo)
- Equity Funds: {[i.get('name') for i in state.get('equity_instruments', [])]}
- Debt Funds: {[i.get('name') for i in state.get('debt_instruments', [])]}
- Gold/Commodity: {[i.get('name') for i in state.get('gold_instruments', [])]}
- REITs: {[i.get('name') for i in state.get('reit_instruments', [])]}

Please format the response in clean, professional GitHub-flavored Markdown following the Explanation Agent specification, complete with executive summary, tables, and mandatory educational disclaimer.
"""

    # Try generating with local Ollama LLM
    try:
        llm = get_llm()
        messages = [
            SystemMessage(content=ExplanationAgent.SYSTEM_PROMPT),
            HumanMessage(content=prompt_context),
        ]
        response = await asyncio.wait_for(llm.ainvoke(messages), timeout=120.0)
        report_text = response.content.strip()
        if report_text and len(report_text) > 150:
            return {"final_report": report_text}
    except Exception as exc:
        print(f"[ExplanationNode] LLM invocation fell back to structured blueprint: {exc}")

    # High quality fallback template
    user_age_val = sb.get('age', 30)
    
    if is_post_job_retired:
        # Decumulation-mode report for post-retirement salaried persons
        corpus_total = state.get('existing_debt_corpus', 0) + state.get('existing_equity_corpus', 0)
        report = f"""# GoalWiser Post-Retirement Wealth Management Report

## ⚠️ Post-Retirement Phase — Corpus Decumulation Mode

You are **{user_age_val} years old** and have completed your primary earning years as a salaried employee. This plan does **not** assume any fresh SIP contributions from salary. Instead, it focuses on:
- Preserving the corpus you have already built (EPF, PPF, NPS, savings)
- Generating a steady, inflation-protected income through Systematic Withdrawal Plans (SWP)
- Managing longevity risk (outliving your money) up to Age 85+

## Client Profile & Risk Assessment
- **Risk Category:** {state.get('risk_profile', 'Moderate')} (Calculated Risk Score: {state.get('risk_score', 0):.2f}/5.0)
- **Age:** {user_age_val} — Post-Retirement (Formerly Salaried)
- **Existing Corpus:** ₹{corpus_total:,.0f}
- **Monthly Income (Pension / Withdrawal):** ₹{state.get('monthly_surplus', 0):,.0f}
- **Insurance Review:** {state.get('coverage_gap_notes') if state.get('coverage_gap_notes') else '✅ Life and Health coverage are aligned with prudent safety standards.'}

> **Important:** At this stage, a senior citizen health insurance top-up (₹50 lakh+ cover) is strongly recommended. Medical inflation in India runs at 12-15% annually.

## Target Feasibility & Corpus Status
- **Total Future Target:** **₹{state.get('inflated_target', 0):,.0f}** (Inflation-adjusted)
- **Available Corpus:** **₹{corpus_total:,.0f}**
- **Plan Status:** **{'✅ Corpus appears sufficient for stated goals' if feasible else '⚠️ Corpus may be insufficient — review withdrawal rate'}**

## Strategic Asset Allocation — Decumulation Focus

| Asset Class | Target Weight | Purpose |
|---|---|---|
| **Debt (Stability)** | {dt}% | Capital preservation, monthly SWP |
| **Equity (Growth)** | {eq}% | Beat inflation, long-term growth |
| **Gold (Hedge)** | {gd}% | Inflation & currency hedge |
| **REITs (Yield)** | {re}% | Regular rental yield income |

## Recommended Action Steps for Post-Retirement
1. **Stop all growth SIPs** — redirect any residual surplus to liquid/overnight funds.
2. **Set up a Systematic Withdrawal Plan (SWP)** from your mutual fund corpus to cover monthly expenses.
3. **Do NOT touch equity corpus** for at least 5 years — let it grow to beat inflation.
4. **Maintain 2 years of expenses** in a liquid fund or sweep-in FD as an emergency buffer.
5. **Review NPS withdrawal strategy** — consider annuity payout to ensure guaranteed monthly income.
6. **Senior Citizen Savings Scheme (SCSS)** — invest up to ₹30 lakh for guaranteed 8.2% returns.
7. Rebalance annually; increase debt allocation by 2% each year as you age.

---
> **Disclaimer:** This report is generated by GoalWiser educational planning software. Consult a SEBI-registered financial advisor before executing investment transactions.
"""
    else:
        # Standard accumulation-mode report
        report = f"""# GoalWiser Financial Strategy Report

## Executive Summary
You have embarked on a comprehensive financial roadmap tailored to your specific financial goals, risk temperament, and cashflow capacity.

## Client Profile & Risk Assessment
- **Risk Category:** {state.get('risk_profile', 'Moderate')} (Calculated Risk Score: {state.get('risk_score', 0):.2f}/5.0)
- **Time Horizon & Cashflow:** Monthly investable capacity of **₹{gcm:,.0f}**.
- **Insurance Review:** {state.get('coverage_gap_notes') if state.get('coverage_gap_notes') else '✅ Life and Health coverage are aligned with prudent safety standards.'}

## Target Feasibility & Strategy
- **Total Future Target:** **₹{state.get('inflated_target', 0):,.0f}** (Inflation-adjusted)
- **Target Rate of Return:** **{state.get('required_nominal_return', 0)*100:.1f}% per annum**
- **Plan Status:** **{'✅ On Track & Feasible' if feasible else '⚠️ Plan Adjustments Recommended'}**

## Strategic Asset Allocation

| Asset Class | Target Weight | Monthly Contribution |
|---|---|---|
| **Equity (Growth)** | {eq}% | ₹{gcm * eq / 100:,.0f} |
| **Debt (Stability)** | {dt}% | ₹{gcm * dt / 100:,.0f} |
| **Gold (Hedge)** | {gd}% | ₹{gcm * gd / 100:,.0f} |
| **REITs (Yield)** | {re}% | ₹{gcm * re / 100:,.0f} |
| **Total Portfolio** | **100%** | **₹{gcm:,.0f} / month** |

## Recommended Action Steps
1. Automate monthly SIP investments according to the asset class weights above.
2. Maintain your designated emergency fund reserve in liquid, high-safety instruments.
3. Rebalance annually or when life circumstances change.

---
> **Disclaimer:** This report is generated by GoalWiser educational planning software. Consult a SEBI-registered financial advisor before executing investment transactions.
"""
    return {"final_report": report}


# ─── Build & Compile the Graph ────────────────────────────────────────────────

def build_pipeline():
    """Build and return the compiled LangGraph pipeline."""
    graph = StateGraph(PlanState)

    graph.add_node("risk_profiling", risk_node)
    graph.add_node("affordability", affordability_node)
    graph.add_node("retirement_aggregation", retirement_node)
    graph.add_node("insurance_adequacy", insurance_node)
    graph.add_node("goal_planning", goal_planning_node)
    graph.add_node("goal_negotiation", goal_negotiation_node)
    graph.add_node("asset_allocation", asset_allocation_node)
    graph.add_node("instrument_recommendation", instrument_recommendation_node)
    graph.add_node("explanation", explanation_node)

    # Parallel tier: the four independent nodes fan out from START (each writes
    # a disjoint set of state keys) and join before goal planning.
    parallel_tier = ["risk_profiling", "affordability", "retirement_aggregation", "insurance_adequacy"]
    for node in parallel_tier:
        graph.add_edge(START, node)
    graph.add_edge(parallel_tier, "goal_planning")

    # Infeasible plans detour through the Goal Negotiator; feasible ones skip it.
    graph.add_conditional_edges(
        "goal_planning",
        route_after_goal_planning,
        {"goal_negotiation": "goal_negotiation", "asset_allocation": "asset_allocation"},
    )
    graph.add_edge("goal_negotiation", "asset_allocation")

    graph.add_edge("asset_allocation", "instrument_recommendation")
    graph.add_edge("instrument_recommendation", "explanation")
    graph.add_edge("explanation", END)

    return graph.compile()


# Singleton pipeline — compiled once, reused for all requests
_pipeline = None


def get_pipeline():
    global _pipeline
    if _pipeline is None:
        _pipeline = build_pipeline()
    return _pipeline


async def run_pipeline(input_state: dict) -> dict:
    """Run the full pipeline on the given input state and return the final state."""
    pipeline = get_pipeline()
    final_state = await pipeline.ainvoke(input_state)
    return final_state


async def stream_pipeline(input_state: dict):
    """
    Run the full pipeline asynchronously and yield real-time progress events.
    Yields an initial start event, followed by per-node completion events,
    and finishes with the full final state.
    """
    pipeline = get_pipeline()
    current_state = dict(input_state)
    
    # Emit immediate start event
    yield {"node": "start", "status": "started"}
    
    async for output in pipeline.astream(input_state, stream_mode="updates"):
        for node_name, state_update in output.items():
            current_state.update(state_update)
            yield {"node": node_name, "status": "completed"}
            
            if node_name == "explanation":
                yield {"node": "final", "status": "completed", "final_state": current_state}

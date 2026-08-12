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
from langgraph.graph import StateGraph, END

from backend.llm_config import get_llm, invoke_with_retry
from backend.tools.agent_tools import (
    score_risk_questionnaire,
    calculate_surplus,
    aggregate_retirement_assets,
    check_insurance_adequacy,
    inflate_target,
    solve_required_return,
    compute_asset_allocation,
)
from backend.tools.lookup_instruments import lookup_instruments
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
    alternatives: list
    goal_rationale: str
    # Asset Allocation outputs
    equity_pct: float
    debt_pct: float
    gold_pct: float
    reit_pct: float
    glide_factor_applied: float
    cushion_adjustment_applied: bool
    allocation_rationale: str
    # Instrument Recommendation outputs
    equity_instruments: list
    debt_instruments: list
    gold_instruments: list
    reit_instruments: list
    instrument_rationale: str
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


# ─── Agent Nodes ──────────────────────────────────────────────────────────────

async def risk_node(state: PlanState) -> PlanState:
    """Risk Profiling Agent node."""
    llm = get_llm()
    sa = state["section_a"]
    user_msg = (
        f"Score these 8 risk questionnaire answers:\n"
        f"Q1={sa['q1']}, Q2={sa['q2']}, Q3={sa['q3']}, Q4={sa['q4']}, "
        f"Q5={sa['q5']}, Q6={sa['q6']}, Q7={sa['q7']}, Q8={sa['q8']}\n\n"
        f"Call the score_risk_questionnaire tool, then return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            RiskProfilingAgent.SYSTEM_PROMPT, user_msg,
            [score_risk_questionnaire], llm
        )
        data = _extract_json(raw)
        return {
            "risk_score": data.get("risk_score", 0),
            "risk_profile": data.get("risk_profile", "Moderate"),
            "inconsistencies_found": data.get("inconsistencies_found", False),
            "inconsistency_notes": data.get("inconsistency_notes"),
            "risk_rationale": data.get("rationale", ""),
        }
    except Exception as e:
        # Fallback: run tool directly and build minimal output
        sa = state["section_a"]
        result = score_risk_questionnaire.invoke({
            "q1": sa["q1"], "q2": sa["q2"], "q3": sa["q3"], "q4": sa["q4"],
            "q5": sa["q5"], "q6": sa["q6"], "q7": sa["q7"], "q8": sa["q8"]
        })
        profile = result["adjusted_profile"]
        return {
            "risk_score": result["average_score"],
            "risk_profile": profile,
            "inconsistencies_found": bool(result["inconsistent_pairs"]),
            "inconsistency_notes": "; ".join(result["inconsistent_pairs"]) or None,
            "risk_rationale": f"Risk scored {result['average_score']:.2f}/5 → {profile} profile.",
        }


async def affordability_node(state: PlanState) -> PlanState:
    """Affordability Agent node."""
    llm = get_llm()
    sb = state["section_b"]
    user_msg = (
        f"Calculate the monthly investable surplus from Section B:\n"
        f"{json.dumps(sb, indent=2)}\n\n"
        f"Call the calculate_surplus tool, then return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            AffordabilityAgent.SYSTEM_PROMPT, user_msg,
            [calculate_surplus], llm
        )
        data = _extract_json(raw)
        return {
            "monthly_surplus": data.get("monthly_surplus", 0),
            "buffer_applied": data.get("buffer_applied", False),
            "emergency_fund_status": data.get("emergency_fund_status", "adequate"),
            "emergency_gap_amount": data.get("emergency_gap_amount", 0),
            "emergency_contribution_monthly": data.get("emergency_contribution_monthly", 0),
            "goal_contribution_monthly": data.get("goal_contribution_monthly", 0),
            "affordability_rationale": data.get("rationale", ""),
        }
    except Exception as e:
        # Fallback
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
        return {
            "monthly_surplus": result["buffered_surplus"],
            "buffer_applied": result["buffer_applied"],
            "emergency_fund_status": ef_status,
            "emergency_gap_amount": result["emergency_fund_gap"],
            "emergency_contribution_monthly": result["emergency_contribution_monthly"],
            "goal_contribution_monthly": result["goal_contribution_monthly"],
            "affordability_rationale": (
                f"Monthly surplus after expenses and EMIs: ₹{result['buffered_surplus']:,.0f}. "
                f"Emergency fund gap: ₹{gap:,.0f}."
            ),
        }


async def retirement_node(state: PlanState) -> PlanState:
    """Retirement Asset Aggregation Agent node."""
    llm = get_llm()
    sc = state["section_c"]
    sb = state["section_b"]
    sd = state["section_d"]
    user_msg = (
        f"Aggregate retirement assets and determine NPS treatment.\n"
        f"user_age={sb.get('age', 30)}, retirement_age={sb.get('retirement_age', 60)}, "
        f"goal_type={sd.get('goal_type', 'general')}, "
        f"goal_timeline_years={sd.get('timeline_years', 10)}\n"
        f"Section C: {json.dumps(sc, indent=2)}\n\n"
        f"Call the aggregate_retirement_assets tool, then return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            RetirementAggregationAgent.SYSTEM_PROMPT, user_msg,
            [aggregate_retirement_assets], llm
        )
        data = _extract_json(raw)
        debt_c = data.get("existing_debt_corpus", 0)
        equity_c = data.get("existing_equity_corpus", 0)
        total_c = debt_c + equity_c
        cushion = "strong" if total_c >= 2_500_000 else ("moderate" if total_c >= 500_000 else "weak")
        nps_t = data.get("nps_treatment", {"action": "not_applicable", "count_toward_goal": False, "rationale": ""})
        return {
            "existing_debt_corpus": debt_c,
            "existing_equity_corpus": equity_c,
            "existing_monthly_debt_contribution": data.get("existing_monthly_debt_contribution", 0),
            "existing_monthly_equity_contribution": data.get("existing_monthly_equity_contribution", 0),
            "nps_treatment": nps_t,
            "counts_toward_current_goal": nps_t.get("count_toward_goal", False),
            "retirement_cushion_strength": data.get("retirement_cushion_strength", cushion),
            "retirement_rationale": data.get("rationale", ""),
        }
    except Exception as e:
        result = aggregate_retirement_assets.invoke({
            "user_age": sb.get("age", 30),
            "retirement_age": sb.get("retirement_age", 60),
            "goal_type": sd.get("goal_type", "general"),
            "goal_timeline_years": sd.get("timeline_years", 10),
            "epf": sc.get("epf", {"balance": 0, "monthly_employee": 0, "monthly_employer": 0}),
            "ppf": sc.get("ppf", {"balance": 0, "monthly_contribution": 0}),
            "nps": sc.get("nps", {"balance": 0, "monthly_contribution": 0, "mode": "auto", "equity_pct_if_active": 50}),
            "vpf": sc.get("vpf"),
            "superannuation": sc.get("superannuation"),
            "other": sc.get("other"),
        })
        total = result["existing_debt_corpus"] + result["existing_equity_corpus"]
        cushion = "strong" if total >= 2_500_000 else ("moderate" if total >= 500_000 else "weak")
        goal_type = sd.get("goal_type", "general").lower()
        years_to_ret = sb.get("retirement_age", 60) - sb.get("age", 30)
        if goal_type == "retirement" or sd.get("timeline_years", 10) >= years_to_ret:
            nps_action = "grow_untouched"
            count = True
        elif goal_type in ("education", "marriage", "house") and years_to_ret > 5:
            nps_action = "avoid_unless_shortfall"
            count = False
        else:
            nps_action = "not_applicable"
            count = False
        nps_t = {"action": nps_action, "count_toward_goal": count, "rationale": "Determined by goal type and timeline."}
        return {
            "existing_debt_corpus": result["existing_debt_corpus"],
            "existing_equity_corpus": result["existing_equity_corpus"],
            "existing_monthly_debt_contribution": result["existing_monthly_debt_contribution"],
            "existing_monthly_equity_contribution": result["existing_monthly_equity_contribution"],
            "nps_treatment": nps_t,
            "counts_toward_current_goal": count,
            "retirement_cushion_strength": cushion,
            "retirement_rationale": f"Total corpus: ₹{total:,.0f} ({cushion} cushion).",
        }


async def insurance_node(state: PlanState) -> PlanState:
    """Insurance Adequacy Agent node."""
    llm = get_llm()
    sf = state["section_f"]
    sb = state["section_b"]
    user_msg = (
        f"Check insurance adequacy:\n"
        f"Section F: {json.dumps(sf, indent=2)}\n"
        f"Dependents: {sb.get('dependents', 0)}, Monthly income: {sb.get('monthly_income', 0)}\n\n"
        f"Call the check_insurance_adequacy tool, then return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            InsuranceAdequacyAgent.SYSTEM_PROMPT, user_msg,
            [check_insurance_adequacy], llm
        )
        data = _extract_json(raw)
        return {
            "life_cover_adequate": data.get("life_cover_adequate", True),
            "health_cover_adequate": data.get("health_cover_adequate", True),
            "coverage_gap_notes": data.get("coverage_gap_notes"),
        }
    except Exception as e:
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
                parts.append(f"Life cover gap: ₹{result['life_gap']:,.0f} (need ₹{result['life_cover_needed']:,.0f}).")
            if not result["health_cover_adequate"]:
                parts.append(f"Health cover gap: ₹{result['health_gap']:,.0f}.")
            notes = " ".join(parts)
        return {
            "life_cover_adequate": result["life_cover_adequate"],
            "health_cover_adequate": result["health_cover_adequate"],
            "coverage_gap_notes": notes,
        }


async def parallel_tier(state: PlanState) -> PlanState:
    """Run all 4 parallel agents concurrently and merge results."""
    results = await asyncio.gather(
        risk_node(state),
        affordability_node(state),
        retirement_node(state),
        insurance_node(state),
        return_exceptions=True,
    )
    merged: PlanState = {}
    for r in results:
        if isinstance(r, Exception):
            print(f"[pipeline] Parallel agent error: {r}")
        else:
            merged.update(r)
    return merged


async def goal_planning_node(state: PlanState) -> PlanState:
    """Goal Planning Agent node."""
    llm = get_llm()
    sd = state["section_d"]
    sg = state.get("section_g", {})
    sb = state["section_b"]
    inflation = state.get("assumed_inflation_rate", 0.06)
    import datetime
    current_year = datetime.date.today().year
    goal_year = current_year + int(sd.get("timeline_years", 10))

    # Determine existing corpus for goal based on NPS treatment
    nps_t = state.get("nps_treatment", {})
    debt_c = state.get("existing_debt_corpus", 0)
    equity_c = state.get("existing_equity_corpus", 0)
    if nps_t.get("count_toward_goal", False):
        existing_corpus = debt_c + equity_c
    else:
        # Subtract NPS balance from corpus
        nps_balance = 0  # approximation - NPS is part of equity corpus
        existing_corpus = debt_c + equity_c * 0.5  # conservative estimate

    user_msg = (
        f"Plan the goal using inflate_target then solve_required_return.\n"
        f"Goal: {json.dumps(sd, indent=2)}\n"
        f"Lumpsum inflows: {json.dumps(sg.get('lumpsum_inflows', []), indent=2)}\n"
        f"goal_contribution_monthly={state.get('goal_contribution_monthly', 0)}, "
        f"risk_profile={state.get('risk_profile', 'Moderate')}, "
        f"existing_corpus_for_goal={existing_corpus}, "
        f"inflation_rate={inflation}, goal_year={goal_year}\n\n"
        f"Call inflate_target first, then solve_required_return. Return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            GoalPlanningAgent.SYSTEM_PROMPT, user_msg,
            [inflate_target, solve_required_return], llm
        )
        data = _extract_json(raw)
        return {
            "inflated_target": data.get("inflated_target", 0),
            "net_amount_needed": data.get("net_amount_needed", 0),
            "required_nominal_return": data.get("required_nominal_return", 0),
            "required_real_return": data.get("required_real_return", 0),
            "feasible": data.get("feasible", True),
            "alternatives": data.get("alternatives", []),
            "goal_rationale": data.get("rationale", ""),
        }
    except Exception as e:
        # Fallback: run tools directly
        inflows = sg.get("lumpsum_inflows", [])
        it_result = inflate_target.invoke({
            "goal_amount": sd.get("goal_amount", 0),
            "amount_is_future_value": sd.get("amount_is_future_value", False),
            "timeline_years": sd.get("timeline_years", 10),
            "inflation_rate": inflation,
            "existing_goal_savings": sd.get("existing_goal_savings", 0),
            "lumpsum_inflows": inflows,
            "loan_financed_pct": sd.get("loan_financed_pct", 0),
            "goal_year": goal_year,
        })
        sr_result = solve_required_return.invoke({
            "net_amount_needed": it_result["net_amount_needed"],
            "monthly_contribution": state.get("goal_contribution_monthly", 0),
            "timeline_years": sd.get("timeline_years", 10),
            "existing_corpus_for_goal": existing_corpus,
            "risk_profile": state.get("risk_profile", "Moderate"),
        })
        alts = [
            {"type": "extended_timeline", "extra_years": None, "new_timeline_years": None, "description": "N/A"},
            {"type": "reduced_goal", "reduced_amount": None, "reduction_pct": None, "description": "N/A"},
            {"type": "increased_contribution", "additional_monthly": None, "new_monthly_total": None, "description": "N/A"},
        ] if sr_result["feasible"] else [
            {"type": "extended_timeline", "extra_years": 3, "new_timeline_years": sd.get("timeline_years", 10) + 3, "description": "Extend timeline by 3 years."},
            {"type": "reduced_goal", "reduced_amount": it_result["inflated_target"] * 0.85, "reduction_pct": 15, "description": "Reduce goal by 15%."},
            {"type": "increased_contribution", "additional_monthly": state.get("goal_contribution_monthly", 0) * 0.3, "new_monthly_total": state.get("goal_contribution_monthly", 0) * 1.3, "description": "Increase monthly contribution by 30%."},
        ]
        return {
            "inflated_target": it_result["inflated_target"],
            "net_amount_needed": it_result["net_amount_needed"],
            "required_nominal_return": sr_result["required_nominal_return"],
            "required_real_return": sr_result["required_real_return"],
            "feasible": sr_result["feasible"],
            "alternatives": alts,
            "goal_rationale": (
                f"Inflation-adjusted target: ₹{it_result['inflated_target']:,.0f}. "
                f"Required return: {sr_result['required_nominal_return']*100:.1f}% nominal. "
                f"Goal is {'feasible' if sr_result['feasible'] else 'infeasible'}."
            ),
        }


async def asset_allocation_node(state: PlanState) -> PlanState:
    """Asset Allocation Agent node."""
    llm = get_llm()
    sd = state["section_d"]
    sb = state["section_b"]
    user_msg = (
        f"Compute asset allocation.\n"
        f"risk_profile={state.get('risk_profile', 'Moderate')}, "
        f"user_age={sb.get('age', 30)}, "
        f"timeline_years={sd.get('timeline_years', 10)}, "
        f"retirement_cushion_strength={state.get('retirement_cushion_strength', 'moderate')}, "
        f"goal_type={sd.get('goal_type', 'general')}, "
        f"feasible={state.get('feasible', True)}\n\n"
        f"Call the compute_asset_allocation tool, then return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            AssetAllocationAgent.SYSTEM_PROMPT, user_msg,
            [compute_asset_allocation], llm
        )
        data = _extract_json(raw)
        return {
            "equity_pct": data.get("equity_pct", 60),
            "debt_pct": data.get("debt_pct", 30),
            "gold_pct": data.get("gold_pct", 6),
            "reit_pct": data.get("reit_pct", 4),
            "glide_factor_applied": data.get("glide_factor_applied", 1.0),
            "cushion_adjustment_applied": data.get("cushion_adjustment_applied", False),
            "allocation_rationale": data.get("rationale", ""),
        }
    except Exception as e:
        result = compute_asset_allocation.invoke({
            "risk_profile": state.get("risk_profile", "Moderate"),
            "user_age": sb.get("age", 30),
            "timeline_years": sd.get("timeline_years", 10),
            "retirement_cushion_strength": state.get("retirement_cushion_strength", "moderate"),
            "goal_type": sd.get("goal_type", "general"),
            "feasible": state.get("feasible", True),
        })
        return {
            "equity_pct": result["equity_pct"],
            "debt_pct": result["debt_pct"],
            "gold_pct": result["gold_pct"],
            "reit_pct": result["reit_pct"],
            "glide_factor_applied": result["glide_factor"],
            "cushion_adjustment_applied": result["cushion_adj_applied"],
            "allocation_rationale": (
                f"Allocation: {result['equity_pct']}% equity, {result['debt_pct']}% debt, "
                f"{result['gold_pct']}% gold, {result['reit_pct']}% REIT."
            ),
        }


async def instrument_recommendation_node(state: PlanState) -> PlanState:
    """Instrument Recommendation Agent node — uses lookup_instruments tool."""
    llm = get_llm()
    sd = state["section_d"]
    gcm = state.get("goal_contribution_monthly", 0)
    user_msg = (
        f"Recommend instruments for each asset class.\n"
        f"risk_profile={state.get('risk_profile', 'Moderate')}, "
        f"timeline_years={sd.get('timeline_years', 10)}, "
        f"goal_contribution_monthly={gcm}\n"
        f"equity_pct={state.get('equity_pct', 60)}, "
        f"debt_pct={state.get('debt_pct', 30)}, "
        f"gold_pct={state.get('gold_pct', 6)}, "
        f"reit_pct={state.get('reit_pct', 4)}\n\n"
        f"Call lookup_instruments for each asset class, then return your JSON output."
    )
    try:
        raw = await _call_agent_with_tools(
            InstrumentRecommendationAgent.SYSTEM_PROMPT, user_msg,
            [lookup_instruments], llm
        )
        data = _extract_json(raw)
        return {
            "equity_instruments": data.get("equity_instruments", []),
            "debt_instruments": data.get("debt_instruments", []),
            "gold_instruments": data.get("gold_instruments", []),
            "reit_instruments": data.get("reit_instruments", []),
            "instrument_rationale": data.get("rationale", ""),
        }
    except Exception as e:
        # Fallback: rule-based instrument selection
        profile = state.get("risk_profile", "Moderate")
        timeline = sd.get("timeline_years", 10)
        eq_amt = gcm * state.get("equity_pct", 60) / 100
        debt_amt = gcm * state.get("debt_pct", 30) / 100
        gold_amt = gcm * state.get("gold_pct", 6) / 100
        reit_amt = gcm * state.get("reit_pct", 4) / 100

        equity_instruments = []
        if profile == "Conservative":
            equity_instruments = [{"name": "Index Fund", "type": "Equity Mutual Fund", "monthly_amount": round(eq_amt)}]
        elif profile == "Moderate":
            equity_instruments = [
                {"name": "Index Fund", "type": "Equity Mutual Fund", "monthly_amount": round(eq_amt * 0.6)},
                {"name": "Diversified Equity Fund", "type": "Equity Mutual Fund", "monthly_amount": round(eq_amt * 0.4)},
            ]
        else:
            equity_instruments = [
                {"name": "Diversified Equity Fund", "type": "Equity Mutual Fund", "monthly_amount": round(eq_amt * 0.6)},
                {"name": "Sector Fund", "type": "Equity Mutual Fund", "monthly_amount": round(eq_amt * 0.4)},
            ]

        debt_instruments = [
            {"name": "Debt Mutual Fund" if timeline >= 3 else "Liquid Fund", "type": "Debt Fund", "monthly_amount": round(debt_amt * 0.7)},
            {"name": "Fixed Deposit", "type": "Bank FD", "monthly_amount": round(debt_amt * 0.3)},
        ]
        gold_instruments = [
            {"name": "Sovereign Gold Bond" if timeline >= 8 else "Gold ETF", "type": "Gold", "monthly_amount": round(gold_amt)}
        ]
        reit_instruments = (
            [{"name": "REIT Index Fund", "type": "REIT", "monthly_amount": round(reit_amt)}]
            if reit_amt > 0 else []
        )
        return {
            "equity_instruments": equity_instruments,
            "debt_instruments": debt_instruments,
            "gold_instruments": gold_instruments,
            "reit_instruments": reit_instruments,
            "instrument_rationale": (
                f"Instruments selected for {profile} profile with {timeline}-year horizon. "
                f"{'SGBs preferred for gold as timeline ≥ 8yr.' if timeline >= 8 else 'Gold ETF used for shorter timeline.'}"
            ),
        }


async def explanation_node(state: PlanState) -> PlanState:
    """Explanation Agent node — synthesises all outputs into markdown report."""
    llm = get_llm(force_json_mode=False)
    context = {k: v for k, v in state.items() if k not in ("section_a",)}
    user_msg = (
        f"Synthesise all agent outputs into a final markdown report for the user.\n"
        f"State context: {json.dumps(context, indent=2, default=str)}\n\n"
        f"Follow the report structure exactly as specified in your system prompt."
    )
    try:
        llm_bare = get_llm(force_json_mode=False)
        messages = [
            SystemMessage(content=ExplanationAgent.SYSTEM_PROMPT),
            HumanMessage(content=user_msg),
        ]
        response = await llm_bare.ainvoke(messages)
        return {"final_report": response.content}
    except Exception as e:
        # Fallback: build a minimal markdown report from state data
        sd = state.get("section_d", {})
        sb = state.get("section_b", {})
        gcm = state.get("goal_contribution_monthly", 0)
        eq = state.get("equity_pct", 60)
        dt = state.get("debt_pct", 30)
        gd = state.get("gold_pct", 6)
        re = state.get("reit_pct", 4)
        feasible = state.get("feasible", True)

        report = f"""# GoalWiser Financial Plan

## Situation Summary
You are planning for **{sd.get('goal_type', 'your goal')}** with a target of ₹{sd.get('goal_amount', 0):,.0f} over {sd.get('timeline_years', 10)} years.

## Your Risk Profile
**{state.get('risk_profile', 'Moderate')}** (Score: {state.get('risk_score', 0):.2f}/5.0)

{state.get('risk_rationale', '')}

## Insurance Check
{'⚠️ **Before investing:** ' + state.get('coverage_gap_notes', '') if state.get('coverage_gap_notes') else '✅ Your insurance coverage is adequate.'}

## Affordability
Monthly investable surplus: **₹{state.get('goal_contribution_monthly', 0):,.0f}**

{state.get('affordability_rationale', '')}

## Goal Feasibility
Inflation-adjusted target: **₹{state.get('inflated_target', 0):,.0f}**
Required return: **{state.get('required_nominal_return', 0)*100:.1f}% nominal**
Status: **{'✅ Feasible' if feasible else '⚠️ Infeasible'}**

{state.get('goal_rationale', '')}

## Recommended Asset Allocation

| Asset Class | Allocation | Monthly (₹) |
|---|---|---|
| Equity | {eq}% | ₹{gcm * eq / 100:,.0f} |
| Debt | {dt}% | ₹{gcm * dt / 100:,.0f} |
| Gold | {gd}% | ₹{gcm * gd / 100:,.0f} |
| REITs | {re}% | ₹{gcm * re / 100:,.0f} |
| **Total** | **100%** | **₹{gcm:,.0f}** |

{state.get('allocation_rationale', '')}

---
> **Disclaimer:** This report is generated by an educational AI simulation tool (Lakshya). It is not licensed financial advice, a regulated investment recommendation, or a guarantee of returns. Please consult a SEBI-registered investment adviser before making financial decisions.
"""
        return {"final_report": report}


# ─── Build & Compile the Graph ────────────────────────────────────────────────

def build_pipeline():
    """Build and return the compiled LangGraph pipeline."""
    graph = StateGraph(PlanState)

    # Add all nodes
    graph.add_node("parallel_tier", parallel_tier)
    graph.add_node("goal_planning", goal_planning_node)
    graph.add_node("asset_allocation", asset_allocation_node)
    graph.add_node("instrument_recommendation", instrument_recommendation_node)
    graph.add_node("explanation", explanation_node)

    # Edges
    graph.set_entry_point("parallel_tier")
    graph.add_edge("parallel_tier", "goal_planning")
    graph.add_edge("goal_planning", "asset_allocation")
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

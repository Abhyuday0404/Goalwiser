"""
backend/negotiator.py
=====================
Goal Negotiator — the agentic part of the goal-planning stage.

When a plan is infeasible (required return > what the risk profile can
realistically deliver), the Negotiator searches for the *least disruptive*
change that makes it feasible. Three levers exist:

    extra_years         — push the goal date out
    reduction_pct       — shrink the goal amount
    extra_monthly_sip   — save more each month (capped by real headroom)

Division of labour (the point of the design):
    * Every number comes from deterministic code (`evaluate_scenario`, which
      wraps the same `solve_required_return` solver the rest of the pipeline
      uses). The LLM can never invent a figure.
    * The LLM decides WHAT TO TRY NEXT, reading the result (and any rule
      violations) of its previous attempt. That feedback loop is the agency.
    * Hard limits are enforced in code: an out-of-bounds proposal is bounced
      back to the agent with the reason, not silently clamped.
    * If the LLM is unavailable, drops tool calls, or finds nothing feasible,
      a deterministic grid search fills in, so the user always gets options.
"""

from __future__ import annotations

import asyncio
import json
from typing import Any, Optional

from backend.tools.agent_tools import solve_required_return

# ─── Hard limits (enforced in code, never by the LLM) ─────────────────────────
MAX_EXTRA_YEARS = 10.0
MAX_REDUCTION_PCT = 30.0
STRETCH_FRACTION_OF_DISCRETIONARY = 0.25   # share of discretionary spend that can plausibly be redirected
MAX_AGENT_TOOL_CALLS = 8
MAX_AGENT_ROUNDS = 5
LLM_TIMEOUT_SECONDS = 60.0


# ─── Deterministic core ───────────────────────────────────────────────────────

def build_base(
    *,
    net_amount_needed: float,
    timeline_years: float,
    monthly_contribution: float,
    existing_corpus: float,
    risk_profile: str,
    inflation_rate: float,
    discretionary_expenses: float,
) -> dict:
    """Snapshot of the infeasible plan plus the limits the negotiator must respect."""
    return {
        "net_amount_needed": float(net_amount_needed),
        "timeline_years": float(timeline_years),
        "monthly_contribution": float(monthly_contribution),
        "existing_corpus": float(existing_corpus),
        "risk_profile": risk_profile,
        "inflation_rate": float(inflation_rate),
        "max_extra_sip": round(max(0.0, float(discretionary_expenses)) * STRETCH_FRACTION_OF_DISCRETIONARY, 2),
    }


def _cost(base: dict, extra_years: float, reduction_pct: float, extra_sip: float) -> float:
    """Disruption score: each lever normalised to its limit, equally weighted. Lower is better."""
    sip_term = (extra_sip / base["max_extra_sip"]) if base["max_extra_sip"] > 0 else 0.0
    return round(extra_years / MAX_EXTRA_YEARS + reduction_pct / MAX_REDUCTION_PCT + sip_term, 4)


def evaluate_scenario(
    base: dict,
    extra_years: float = 0.0,
    reduction_pct: float = 0.0,
    extra_monthly_sip: float = 0.0,
) -> dict:
    """
    Evaluate one proposed change against the real solver.

    Returns a dict with `valid` (False + `violations` if a hard limit is broken),
    and, when valid, the required return and `feasible` verdict.

    Extending the timeline also inflates the amount needed (goals are in today's
    rupees), so extra_years is not a free lever. This slightly overstates the
    need for goals with fixed-rupee offsets (savings, loans) — i.e. it errs
    on the cautious side.
    """
    extra_years = float(extra_years)
    reduction_pct = float(reduction_pct)
    extra_monthly_sip = float(extra_monthly_sip)

    violations = []
    if not 0 <= extra_years <= MAX_EXTRA_YEARS:
        violations.append(f"extra_years must be between 0 and {MAX_EXTRA_YEARS:g}")
    if not 0 <= reduction_pct <= MAX_REDUCTION_PCT:
        violations.append(f"reduction_pct must be between 0 and {MAX_REDUCTION_PCT:g}")
    if not 0 <= extra_monthly_sip <= base["max_extra_sip"] + 1e-9:
        violations.append(
            f"extra_monthly_sip must be between 0 and {base['max_extra_sip']:,.0f} "
            f"(the user's realistic savings headroom)"
        )

    scenario = {
        "extra_years": extra_years,
        "reduction_pct": reduction_pct,
        "extra_monthly_sip": extra_monthly_sip,
    }
    if violations:
        return {**scenario, "valid": False, "feasible": False, "violations": violations}

    timeline = base["timeline_years"] + extra_years
    needed = (
        base["net_amount_needed"]
        * (1 + base["inflation_rate"]) ** extra_years
        * (1 - reduction_pct / 100.0)
    )
    sip = base["monthly_contribution"] + extra_monthly_sip
    solved = solve_required_return.func(
        net_amount_needed=needed,
        monthly_contribution=sip,
        timeline_years=timeline,
        existing_corpus_for_goal=base["existing_corpus"],
        risk_profile=base["risk_profile"],
    )
    return {
        **scenario,
        "valid": True,
        "violations": [],
        "new_timeline_years": round(timeline, 1),
        "adjusted_net_needed": round(needed, 2),
        "new_monthly_total": round(sip, 2),
        "required_nominal_return": solved["required_nominal_return"],
        "max_realistic_return": solved["max_realistic_return"],
        "feasible": bool(solved["feasible"]),
        "cost": _cost(base, extra_years, reduction_pct, extra_monthly_sip),
    }


def _sip_steps(base: dict, n: int) -> list[float]:
    cap = base["max_extra_sip"]
    if cap <= 0:
        return [0.0]
    return [round(cap * i / n, 2) for i in range(n + 1)]


def single_lever_minimum(base: dict) -> dict[str, Optional[dict]]:
    """Smallest change on each lever *alone* that makes the plan feasible (None if impossible)."""
    out: dict[str, Optional[dict]] = {"extended_timeline": None, "reduced_goal": None, "increased_contribution": None}

    for y in range(1, int(MAX_EXTRA_YEARS) + 1):
        sc = evaluate_scenario(base, extra_years=y)
        if sc["feasible"]:
            out["extended_timeline"] = sc
            break

    for r in range(1, int(MAX_REDUCTION_PCT) + 1):
        sc = evaluate_scenario(base, reduction_pct=r)
        if sc["feasible"]:
            out["reduced_goal"] = sc
            break

    for s in _sip_steps(base, 50)[1:]:
        sc = evaluate_scenario(base, extra_monthly_sip=s)
        if sc["feasible"]:
            out["increased_contribution"] = sc
            break

    return out


def grid_search_best(base: dict) -> Optional[dict]:
    """Lowest-disruption feasible combination over a coarse grid (the deterministic fallback)."""
    best: Optional[dict] = None
    for y in range(0, int(MAX_EXTRA_YEARS) + 1):
        for r in range(0, int(MAX_REDUCTION_PCT) + 1, 2):
            for s in _sip_steps(base, 10):
                sc = evaluate_scenario(base, y, r, s)
                if sc["feasible"] and (best is None or sc["cost"] < best["cost"]):
                    best = sc
    return best


# ─── LLM exploration loop ─────────────────────────────────────────────────────

AGENT_SYSTEM_PROMPT = """You are the Goal Negotiator for a financial-planning system.
The client's goal plan is NOT feasible as stated. Find the LEAST DISRUPTIVE change that makes it feasible.

You may adjust three levers:
  extra_years        (0 to {max_years:g})   — delay the goal
  reduction_pct      (0 to {max_red:g})     — shrink the goal amount
  extra_monthly_sip  (0 to {max_sip:,.0f})  — save more each month

Rules:
- Use the try_scenario tool to test combinations. NEVER state any figure yourself; only the tool's results are real.
- Prefer small changes spread across levers over one large change. Delaying a goal also raises its inflated cost.
- If the tool reports violations, fix the proposal and try again.
- You have at most {max_calls} tool calls. When you have found a good feasible option, stop calling tools and reply with one short sentence."""


def _make_try_tool(base: dict, trace: list):
    from langchain_core.tools import StructuredTool

    def try_scenario(extra_years: float = 0.0, reduction_pct: float = 0.0, extra_monthly_sip: float = 0.0) -> str:
        """Evaluate one combination of levers against the real solver and report whether it is feasible."""
        result = evaluate_scenario(base, extra_years, reduction_pct, extra_monthly_sip)
        trace.append({"step": len(trace) + 1, "source": "agent", **result})
        if not result["valid"]:
            return json.dumps({"valid": False, "violations": result["violations"]})
        return json.dumps({
            "valid": True,
            "feasible": result["feasible"],
            "required_nominal_return": result["required_nominal_return"],
            "max_realistic_return": result["max_realistic_return"],
            "new_timeline_years": result["new_timeline_years"],
            "disruption_cost": result["cost"],
        })

    return StructuredTool.from_function(func=try_scenario, name="try_scenario", description=try_scenario.__doc__)


async def _agent_explore(base: dict, llm, trace: list) -> Optional[str]:
    """Run the tool-calling loop. Returns the agent's closing sentence (or None)."""
    from langchain_core.messages import HumanMessage, SystemMessage, ToolMessage

    tool = _make_try_tool(base, trace)
    bound = llm.bind_tools([tool])
    messages = [
        SystemMessage(content=AGENT_SYSTEM_PROMPT.format(
            max_years=MAX_EXTRA_YEARS, max_red=MAX_REDUCTION_PCT,
            max_sip=base["max_extra_sip"], max_calls=MAX_AGENT_TOOL_CALLS,
        )),
        HumanMessage(content=(
            f"Amount needed (net of savings): ₹{base['net_amount_needed']:,.0f} "
            f"in {base['timeline_years']:g} years. Current monthly saving for this goal: "
            f"₹{base['monthly_contribution']:,.0f}. Existing corpus: ₹{base['existing_corpus']:,.0f}. "
            f"Risk profile: {base['risk_profile']}. Inflation: {base['inflation_rate']*100:.1f}%."
        )),
    ]

    calls_made = 0
    closing: Optional[str] = None
    for _ in range(MAX_AGENT_ROUNDS):
        response = await asyncio.wait_for(bound.ainvoke(messages), timeout=LLM_TIMEOUT_SECONDS)
        messages.append(response)
        tool_calls = getattr(response, "tool_calls", None) or []
        if not tool_calls:
            closing = (response.content or "").strip() or None
            break
        for tc in tool_calls:
            if calls_made >= MAX_AGENT_TOOL_CALLS:
                content = json.dumps({"error": "tool-call budget exhausted"})
            else:
                calls_made += 1
                try:
                    content = tool.invoke(tc["args"])
                except Exception as exc:   # malformed args from a small model
                    content = json.dumps({"error": f"bad arguments: {exc}"})
            messages.append(ToolMessage(content=content, tool_call_id=tc["id"]))
        if calls_made >= MAX_AGENT_TOOL_CALLS:
            break
    return closing


# ─── Public entry point ───────────────────────────────────────────────────────

def _fmt_pct(x: float) -> str:
    return f"{x * 100:.1f}%"


def _alternatives(base: dict, inflated_target: float, singles: dict, recommended: Optional[dict]) -> list[dict]:
    """Frontend-compatible alternatives list; every figure is solver-computed."""
    alts: list[dict] = []

    sc = singles["extended_timeline"]
    alts.append({
        "type": "extended_timeline",
        "extra_years": sc["extra_years"] if sc else None,
        "new_timeline_years": sc["new_timeline_years"] if sc else None,
        "required_nominal_return": sc["required_nominal_return"] if sc else None,
        "description": (
            f"Extend the goal by {sc['extra_years']:g} year(s) to {sc['new_timeline_years']:g} years; "
            f"required return drops to {_fmt_pct(sc['required_nominal_return'])} "
            f"(limit {_fmt_pct(sc['max_realistic_return'])}). Note the goal also costs more after inflation."
            if sc else f"Delaying the goal alone (up to {MAX_EXTRA_YEARS:g} years) is not enough."
        ),
    })

    sc = singles["reduced_goal"]
    alts.append({
        "type": "reduced_goal",
        "reduced_amount": round(inflated_target * (1 - sc["reduction_pct"] / 100), 2) if sc else None,
        "reduction_pct": sc["reduction_pct"] if sc else None,
        "required_nominal_return": sc["required_nominal_return"] if sc else None,
        "description": (
            f"Reduce the goal by {sc['reduction_pct']:g}%; required return drops to "
            f"{_fmt_pct(sc['required_nominal_return'])} (limit {_fmt_pct(sc['max_realistic_return'])})."
            if sc else f"Shrinking the goal alone (up to {MAX_REDUCTION_PCT:g}%) is not enough."
        ),
    })

    sc = singles["increased_contribution"]
    alts.append({
        "type": "increased_contribution",
        "additional_monthly": sc["extra_monthly_sip"] if sc else None,
        "new_monthly_total": sc["new_monthly_total"] if sc else None,
        "required_nominal_return": sc["required_nominal_return"] if sc else None,
        "description": (
            f"Save ₹{sc['extra_monthly_sip']:,.0f} more per month (₹{sc['new_monthly_total']:,.0f} total); "
            f"required return drops to {_fmt_pct(sc['required_nominal_return'])}."
            if sc else
            f"Saving more alone is not enough within the user's headroom (₹{base['max_extra_sip']:,.0f}/month)."
        ),
    })

    if recommended:
        parts = []
        if recommended["extra_years"]:
            parts.append(f"delay by {recommended['extra_years']:g} year(s)")
        if recommended["reduction_pct"]:
            parts.append(f"trim the goal by {recommended['reduction_pct']:g}%")
        if recommended["extra_monthly_sip"]:
            parts.append(f"save ₹{recommended['extra_monthly_sip']:,.0f} more per month")
        alts.append({
            "type": "recommended_combination",
            "extra_years": recommended["extra_years"],
            "new_timeline_years": recommended["new_timeline_years"],
            "reduction_pct": recommended["reduction_pct"],
            "reduced_amount": round(inflated_target * (1 - recommended["reduction_pct"] / 100), 2),
            "additional_monthly": recommended["extra_monthly_sip"],
            "new_monthly_total": recommended["new_monthly_total"],
            "required_nominal_return": recommended["required_nominal_return"],
            "description": "Recommended mix: " + (", ".join(parts) or "no change") +
                           f" — required return {_fmt_pct(recommended['required_nominal_return'])} "
                           f"(limit {_fmt_pct(recommended['max_realistic_return'])}).",
        })
    return alts


async def negotiate_goal(base: dict, inflated_target: float, llm=None) -> dict:
    """
    Find a feasible adjustment for an infeasible plan.

    `llm=None` skips the agent and uses the deterministic search only.
    """
    trace: list[dict] = []
    agent_note: Optional[str] = None
    agent_error: Optional[str] = None

    if llm is not None:
        try:
            agent_note = await _agent_explore(base, llm, trace)
        except Exception as exc:   # Ollama down, timeout, protocol error…
            agent_error = f"{type(exc).__name__}: {exc}"

    feasible_tried = [t for t in trace if t.get("valid") and t.get("feasible")]
    if feasible_tried:
        recommended = min(feasible_tried, key=lambda t: t["cost"])
        source = "agent"
    else:
        recommended = grid_search_best(base)
        source = "deterministic_search" if recommended else None
        if recommended:
            trace.append({"step": len(trace) + 1, "source": "deterministic_search", **recommended})

    singles = single_lever_minimum(base)
    return {
        "recommended": recommended,
        "recommended_source": source,
        "plan_can_be_made_feasible": recommended is not None,
        "agent_used": llm is not None and agent_error is None,
        "agent_error": agent_error,
        "agent_note": agent_note,   # free text; never shown as fact, kept for the audit trail
        "trace": trace,
        "limits": {
            "max_extra_years": MAX_EXTRA_YEARS,
            "max_reduction_pct": MAX_REDUCTION_PCT,
            "max_extra_monthly_sip": base["max_extra_sip"],
        },
        "alternatives": _alternatives(base, inflated_target, singles, recommended),
    }

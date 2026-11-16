"""
Tests for the Goal Negotiator (backend/negotiator.py).

The LLM is replaced by a scripted fake, so these run without Ollama and check
the *loop mechanics*: tool results are fed back, hard limits are enforced in
code, and the deterministic fallback takes over when the agent fails.
"""

import asyncio

from langchain_core.messages import AIMessage

from backend import negotiator as ng
from backend.tools.agent_tools import solve_required_return


# A plan that is infeasible as stated but fixable within the limits:
# ₹60L-equivalent need in 6 years, saving ₹60k/month, Moderate (max return 11%).
BASE = ng.build_base(
    net_amount_needed=8_500_000,
    timeline_years=6,
    monthly_contribution=60_000,
    existing_corpus=0,
    risk_profile="Moderate",
    inflation_rate=0.06,
    discretionary_expenses=40_000,   # → ₹10k/month of realistic headroom
)

# Hopeless: ₹5 Cr in 5 years on ₹10k/month.
HOPELESS = ng.build_base(
    net_amount_needed=50_000_000,
    timeline_years=5,
    monthly_contribution=10_000,
    existing_corpus=0,
    risk_profile="Moderate",
    inflation_rate=0.06,
    discretionary_expenses=20_000,
)


class ScriptedLLM:
    """Stands in for ChatOllama: replays a list of AIMessages from bind_tools().ainvoke()."""

    def __init__(self, script):
        self.script = list(script)
        self.seen_messages = []

    def bind_tools(self, tools):
        return self

    async def ainvoke(self, messages):
        self.seen_messages.append(list(messages))
        if not self.script:
            return AIMessage(content="done")
        item = self.script.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def call(args, call_id="c1"):
    return AIMessage(content="", tool_calls=[{"name": "try_scenario", "args": args, "id": call_id}])


def run(coro):
    return asyncio.run(coro)


# ─── Deterministic core ───────────────────────────────────────────────────────

def test_base_plan_is_infeasible_and_fixable():
    assert ng.evaluate_scenario(BASE)["feasible"] is False
    assert ng.grid_search_best(BASE) is not None


def test_hopeless_plan_has_no_feasible_scenario():
    assert ng.grid_search_best(HOPELESS) is None


def test_extending_timeline_also_inflates_the_need():
    plain = ng.evaluate_scenario(BASE, extra_years=2)
    assert plain["adjusted_net_needed"] > BASE["net_amount_needed"]


def test_evaluation_agrees_with_the_pipeline_solver():
    sc = ng.evaluate_scenario(BASE, extra_years=2, extra_monthly_sip=10_000)
    direct = solve_required_return.invoke({
        "net_amount_needed": sc["adjusted_net_needed"],
        "monthly_contribution": sc["new_monthly_total"],
        "timeline_years": sc["new_timeline_years"],
        "existing_corpus_for_goal": 0,
        "risk_profile": "Moderate",
    })
    assert direct["feasible"] == sc["feasible"]
    assert direct["required_nominal_return"] == sc["required_nominal_return"]


def test_out_of_bounds_proposals_are_rejected_not_clamped():
    for kwargs in ({"extra_years": 25}, {"reduction_pct": 60}, {"extra_monthly_sip": 1_000_000}, {"extra_years": -1}):
        r = ng.evaluate_scenario(BASE, **kwargs)
        assert r["valid"] is False and r["feasible"] is False and r["violations"]


def test_single_lever_minimums_really_are_minimal_and_feasible():
    singles = ng.single_lever_minimum(BASE)
    sc = singles["extended_timeline"]
    if sc:
        assert sc["feasible"]
        assert not ng.evaluate_scenario(BASE, extra_years=sc["extra_years"] - 1)["feasible"]


# ─── Agent loop ───────────────────────────────────────────────────────────────

def test_agent_feedback_loop_uses_tool_results_and_picks_cheapest_feasible():
    llm = ScriptedLLM([
        call({"extra_years": 0, "reduction_pct": 0, "extra_monthly_sip": 99_999}, "c1"),     # violates headroom
        call({"extra_years": 3, "reduction_pct": 0, "extra_monthly_sip": 10_000}, "c2"),     # feasible, costly
        call({"extra_years": 2, "reduction_pct": 0, "extra_monthly_sip": 10_000}, "c3"),     # feasible, cheaper
        AIMessage(content="Delay two years and save a bit more."),
    ])
    result = run(ng.negotiate_goal(BASE, inflated_target=12_000_000, llm=llm))

    assert result["agent_used"] and result["recommended_source"] == "agent"
    rec = result["recommended"]
    assert rec["feasible"] and (rec["extra_years"], rec["extra_monthly_sip"]) == (2, 10_000)

    # The rejection reached the model as tool feedback, so it could correct itself.
    fed_back = " ".join(str(m.content) for m in llm.seen_messages[1] if getattr(m, "type", "") == "tool")
    assert "violations" in fed_back

    # The audit trail keeps every attempt, including the invalid one.
    assert [t["valid"] for t in result["trace"]] == [False, True, True]
    assert result["agent_note"] == "Delay two years and save a bit more."


def test_agent_cannot_smuggle_an_unverified_plan():
    """A scenario is recommended only if the solver says it is feasible."""
    llm = ScriptedLLM([call({"extra_years": 0, "reduction_pct": 1, "extra_monthly_sip": 0}), AIMessage(content="this works!")])
    result = run(ng.negotiate_goal(BASE, 12_000_000, llm=llm))
    assert result["recommended_source"] == "deterministic_search"   # agent's attempt was infeasible
    assert result["recommended"]["feasible"]


def test_fallback_when_llm_raises():
    llm = ScriptedLLM([ConnectionError("ollama down")])
    result = run(ng.negotiate_goal(BASE, 12_000_000, llm=llm))
    assert result["agent_used"] is False and "ollama down" in result["agent_error"]
    assert result["plan_can_be_made_feasible"] and result["recommended_source"] == "deterministic_search"


def test_fallback_when_agent_makes_no_tool_calls():
    llm = ScriptedLLM([AIMessage(content="I think you should just save more.")])
    result = run(ng.negotiate_goal(BASE, 12_000_000, llm=llm))
    assert result["recommended_source"] == "deterministic_search"


def test_malformed_tool_arguments_do_not_crash_the_loop():
    llm = ScriptedLLM([call({"extra_years": "soon"}), AIMessage(content="ok")])
    result = run(ng.negotiate_goal(BASE, 12_000_000, llm=llm))
    assert result["plan_can_be_made_feasible"]


def test_tool_call_budget_is_enforced():
    llm = ScriptedLLM([call({"extra_years": 1}, f"c{i}") for i in range(20)])
    result = run(ng.negotiate_goal(BASE, 12_000_000, llm=llm))
    agent_steps = [t for t in result["trace"] if t["source"] == "agent"]
    assert len(agent_steps) <= ng.MAX_AGENT_TOOL_CALLS


def test_hopeless_plan_is_reported_honestly():
    result = run(ng.negotiate_goal(HOPELESS, 60_000_000, llm=None))
    assert result["plan_can_be_made_feasible"] is False and result["recommended"] is None
    assert all(a["type"] != "recommended_combination" for a in result["alternatives"])
    assert all("not enough" in a["description"] for a in result["alternatives"])


def test_alternatives_are_frontend_compatible_and_solver_backed():
    result = run(ng.negotiate_goal(BASE, 12_000_000, llm=None))
    types = [a["type"] for a in result["alternatives"]]
    assert types[:3] == ["extended_timeline", "reduced_goal", "increased_contribution"]
    assert types[-1] == "recommended_combination"
    rec = result["alternatives"][-1]
    assert rec["required_nominal_return"] <= 0.11   # Moderate profile's realistic ceiling

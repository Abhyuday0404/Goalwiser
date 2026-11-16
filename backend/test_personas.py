"""
Persona regression suite — runs the real LangGraph pipeline end to end.

Each persona has hand-reasoned expectations (see comments), asserted as
properties rather than brittle exact numbers. The LLM is disabled, so the
suite is deterministic and needs no Ollama: the explanation node uses its
template fallback and the Goal Negotiator uses its deterministic search.

Run:  python -m pytest backend/test_personas.py
"""

import asyncio

import pytest

from backend import pipeline
from backend.negotiator import MAX_EXTRA_YEARS, MAX_REDUCTION_PCT
from backend.tools.agent_tools import solve_required_return


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    def _unavailable():
        raise RuntimeError("LLM disabled for deterministic persona tests")
    monkeypatch.setattr(pipeline, "get_llm", _unavailable)


def make_input(*, age, income, fixed, disc, goals, risk_q=3, savings=0, retirement_age=60,
               income_type="fixed", loans=None, life=True, health=True, dependents=0):
    return {
        "section_a": {f"q{i}": risk_q for i in range(1, 9)},
        "section_b": {
            "age": age, "retirement_age": retirement_age, "monthly_income": income,
            "income_type": income_type, "fixed_expenses": fixed, "discretionary_expenses": disc,
            "liquid_savings": savings, "dependents": dependents, "loans": loans or [],
        },
        "section_c": {},
        "section_d": {"goals": goals},
        "section_f": {
            "has_life_insurance": life, "life_sum_assured": income * 12 * 15 if life else 0,
            "has_health_insurance": health, "health_sum_insured": 1_000_000 if health else 0,
            "covers_all_dependents": True,
        },
        "section_g": {"lumpsum_inflows": []},
        "assumed_inflation_rate": 0.06,
        "user_age": age,
        "retirement_age": retirement_age,
    }


def goal(kind, amount, years):
    return {"goal_type": kind, "goal_amount": amount, "amount_is_future_value": False,
            "timeline_years": years, "existing_goal_savings": 0, "loan_financed_pct": 0.0}


def run_plan(inp):
    return asyncio.run(pipeline.run_pipeline(inp))


def assert_allocation_is_sane(st):
    total = st["equity_pct"] + st["debt_pct"] + st["gold_pct"] + st["reit_pct"]
    assert total == pytest.approx(100.0, abs=0.2)
    assert all(st[k] >= 0 for k in ("equity_pct", "debt_pct", "gold_pct", "reit_pct"))


def assert_instruments_sum_to_surplus(st):
    gcm = st["goal_contribution_monthly"]
    amounts = sum(i["monthly_amount"] for k in ("equity_instruments", "debt_instruments", "gold_instruments", "reit_instruments")
                  for i in st[k])
    assert amounts == pytest.approx(gcm, abs=0.05)


# ─── Personas ─────────────────────────────────────────────────────────────────

def test_p1_comfortable_saver_is_feasible_and_skips_negotiation():
    # ₹50k/month surplus, full emergency fund, ₹30L house in 10y → easily feasible.
    st = run_plan(make_input(age=28, income=100_000, fixed=35_000, disc=15_000, savings=210_000,
                             goals=[goal("House", 3_000_000, 10)]))
    assert st["feasible"] is True
    assert "negotiation" not in st                       # conditional edge skipped the negotiator
    assert st["goal_contribution_monthly"] == pytest.approx(50_000)
    assert st["emergency_fund_status"] == "adequate"
    assert_allocation_is_sane(st)
    assert_instruments_sum_to_surplus(st)
    assert st["final_report"]


def test_p2_stretch_goal_is_negotiated_into_a_verified_plan():
    # ₹60L today-money in 6y on ₹60k/month: infeasible as stated, fixable with a delay and/or more saving.
    st = run_plan(make_input(age=34, income=150_000, fixed=50_000, disc=40_000, savings=300_000,
                             goals=[goal("House", 6_000_000, 6)]))
    assert st["feasible"] is False
    neg = st["negotiation"]
    assert neg["plan_can_be_made_feasible"]
    rec = neg["recommended"]

    # Limits enforced in code.
    assert 0 <= rec["extra_years"] <= MAX_EXTRA_YEARS
    assert 0 <= rec["reduction_pct"] <= MAX_REDUCTION_PCT
    assert 0 <= rec["extra_monthly_sip"] <= neg["limits"]["max_extra_monthly_sip"]

    # Re-verify the recommendation with the solver, independently of the negotiator.
    check = solve_required_return.invoke({
        "net_amount_needed": rec["adjusted_net_needed"],
        "monthly_contribution": rec["new_monthly_total"],
        "timeline_years": rec["new_timeline_years"],
        "existing_corpus_for_goal": st["goal_existing_corpus"],
        "risk_profile": st["risk_profile"],
    })
    assert check["feasible"]

    types = [a["type"] for a in st["alternatives"]]
    assert "recommended_combination" in types
    assert_allocation_is_sane(st)                         # pipeline continued past the negotiator


def test_p3_hopeless_goal_is_reported_honestly():
    # ₹5 Cr in 5y on ~₹10k/month cannot be rescued within the negotiator's limits.
    st = run_plan(make_input(age=35, income=60_000, fixed=30_000, disc=15_000,
                             goals=[goal("Business", 50_000_000, 5)]))
    assert st["feasible"] is False
    assert st["negotiation"]["plan_can_be_made_feasible"] is False
    assert all(a["type"] != "recommended_combination" for a in st["alternatives"])
    assert st["final_report"]


def test_p4_conservative_short_horizon_keeps_equity_low():
    # Regression: allocation used to ignore the goal horizon (always 10y) → ~47% equity for a 2-year goal.
    st = run_plan(make_input(age=30, income=80_000, fixed=30_000, disc=10_000, savings=180_000,
                             risk_q=1, goals=[goal("Car", 500_000, 2)]))
    assert st["risk_profile"] == "Conservative"
    assert st["equity_pct"] <= 25
    assert_allocation_is_sane(st)


def test_p5_young_aggressive_long_horizon_holds_more_equity_than_conservative_short():
    young = run_plan(make_input(age=25, income=90_000, fixed=30_000, disc=10_000, savings=180_000,
                                risk_q=5, goals=[goal("Retirement", 50_000_000, 35)]))
    short = run_plan(make_input(age=30, income=80_000, fixed=30_000, disc=10_000, savings=180_000,
                                risk_q=1, goals=[goal("Car", 500_000, 2)]))
    assert young["risk_profile"] == "Aggressive"
    assert young["equity_pct"] >= 70
    assert young["equity_pct"] > short["equity_pct"] + 40


def test_p6_overspender_gets_zero_contribution_and_no_crash():
    st = run_plan(make_input(age=29, income=40_000, fixed=30_000, disc=20_000,
                             goals=[goal("Trip", 300_000, 3)]))
    assert st["goal_contribution_monthly"] == 0
    assert st["monthly_surplus"] < 0
    assert st["final_report"]


def test_p7_retired_salaried_client_switches_to_decumulation():
    st = run_plan(make_input(age=63, income=50_000, fixed=30_000, disc=5_000, savings=600_000,
                             retirement_age=60, goals=[goal("Medical", 500_000, 3)]))
    assert st["is_post_job_retired"] is True
    assert st["goal_contribution_monthly"] == 0
    assert "Post-Retirement" in st["final_report"]


def test_p8_missing_insurance_is_flagged():
    st = run_plan(make_input(age=32, income=100_000, fixed=35_000, disc=15_000, savings=210_000,
                             life=False, health=False, dependents=2,
                             goals=[goal("House", 3_000_000, 10)]))
    assert st["life_cover_adequate"] is False and st["health_cover_adequate"] is False
    assert st["coverage_gap_notes"]


def test_p9_inconsistent_risk_answers_lean_conservative():
    inp = make_input(age=30, income=100_000, fixed=35_000, disc=15_000, savings=210_000,
                     goals=[goal("House", 3_000_000, 10)])
    # Loves risk in Q1 but cannot tolerate daily swings in Q6 → flagged inconsistent.
    inp["section_a"].update({"q1": 5, "q6": 1, "q2": 5, "q3": 5, "q4": 5, "q5": 5, "q7": 5, "q8": 5})
    st = run_plan(inp)
    assert st["inconsistencies_found"] is True
    assert st["risk_profile"] == "Moderate"               # Aggressive average, stepped down one notch


# ─── Graph shape ──────────────────────────────────────────────────────────────

def test_graph_runs_the_four_independent_agents_in_parallel():
    edges = {(e.source, e.target) for e in pipeline.get_pipeline().get_graph().edges}
    tier = ["risk_profiling", "affordability", "retirement_aggregation", "insurance_adequacy"]
    for node in tier:
        assert ("__start__", node) in edges               # all fan out from START …
        assert (node, "goal_planning") in edges           # … and join at goal planning
    # No chaining between tier members (the old graph was a straight line).
    assert not any(s in tier and t in tier for s, t in edges)


def test_router_sends_only_infeasible_plans_to_the_negotiator():
    assert pipeline.route_after_goal_planning({"feasible": True}) == "asset_allocation"
    assert pipeline.route_after_goal_planning({"feasible": False}) == "goal_negotiation"

"""
Product rules for the mutual-funds-only planner.

  * The only fund houses shown are the fixed list in tools/amc_data.py.
  * No stock, REIT or Sovereign Gold Bond appears; gold is taxed as a gold fund.
  * A language model that names a product itself is overruled.
  * The removed stock/portfolio routes stay removed.
  * CORS and the login secret are not wide open.

Run:  python -m pytest backend/test_product_rules.py
"""

import json

import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

from backend import auth, pipeline
from backend.main import app
from backend.test_personas import goal, make_input, run_plan
from backend.tools.amc_data import POPULAR_AMCS, amc_report_section


def _no_llm():
    raise RuntimeError("LLM disabled")


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    monkeypatch.setattr(pipeline, "get_llm", _no_llm)


PLANS = {
    "long_aggressive": dict(age=28, income=100_000, fixed=35_000, disc=15_000, savings=210_000,
                            risk_q=5, goals=[goal("Retirement", 30_000_000, 32)]),
    "short_cautious": dict(age=30, income=80_000, fixed=30_000, disc=10_000, savings=180_000,
                           risk_q=1, goals=[goal("Trip", 300_000, 2)]),
    "retired": dict(age=63, income=50_000, fixed=30_000, disc=5_000, savings=600_000,
                    goals=[goal("Medical", 500_000, 3)]),
}


@pytest.mark.parametrize("plan", PLANS)
def test_only_listed_amcs_are_named(plan):
    st = run_plan(make_input(**PLANS[plan]))
    assert st["popular_amcs"] == POPULAR_AMCS
    assert st["final_report"].endswith(amc_report_section())
    # Apart from the AMC section, nothing names a company, security or product.
    st["final_report"] = st["final_report"].removesuffix(amc_report_section())
    text = json.dumps({k: st.get(k) for k in (
        "equity_instruments", "debt_instruments", "gold_instruments", "reit_instruments",
        "instrument_rationale", "tax_summary", "alternatives", "final_report",
    )}, ensure_ascii=False, default=str)
    # tax_info carries reference notes per asset class; none may name a product either.
    assert pipeline._named_products(text) == []
    assert st["reit_pct"] == 0 and st["reit_instruments"] == []
    assert all(i["tax_info"]["asset_class"] == "gold_etf" for i in st["gold_instruments"])


def test_long_horizon_no_longer_gets_reits():
    st = run_plan(make_input(**PLANS["long_aggressive"]))
    assert st["reit_pct"] == 0
    assert st["equity_pct"] + st["debt_pct"] + st["gold_pct"] == pytest.approx(100, abs=0.2)


class NamingLLM:
    """A model that ignores the instruction and recommends a scheme."""

    def bind_tools(self, tools):
        return self

    async def ainvoke(self, messages):
        return AIMessage(content="# Plan\n" + "You should buy HDFC Flexi Cap Fund today. " * 10)


def test_model_that_names_a_fund_is_overruled(monkeypatch):
    monkeypatch.setattr(pipeline, "get_llm", lambda: NamingLLM())
    st = run_plan(make_input(**PLANS["short_cautious"]))
    assert "HDFC Flexi Cap" not in st["final_report"]
    assert st["final_report"].endswith(amc_report_section())


class PlainLLM(NamingLLM):
    async def ainvoke(self, messages):
        return AIMessage(content="# Plan\n" + "Invest a fixed amount every month. " * 10)


def test_model_written_report_also_gets_the_amc_list(monkeypatch):
    monkeypatch.setattr(pipeline, "get_llm", lambda: PlainLLM())
    st = run_plan(make_input(**PLANS["short_cautious"]))
    assert "Invest a fixed amount" in st["final_report"]
    assert st["final_report"].endswith(amc_report_section())


def test_name_check_ignores_ordinary_words():
    assert pipeline._named_products("Self-reliance matters. The x axis shows years.") == []
    assert pipeline._named_products("Axis and SGB and REITs") == ["Axis", "REITs", "SGB"]


# ─── API surface and security ─────────────────────────────────────────────────

client = TestClient(app)


def test_market_and_portfolio_routes_are_gone():
    paths = {getattr(r, "path", "") for r in app.routes}
    assert not any("market-rates" in p or "portfolio" in p or "sentinel" in p for p in paths)


def _preflight(origin):
    return client.options("/api/analyze", headers={
        "Origin": origin, "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization",
    })


def test_cors_allows_the_local_frontend_only():
    assert _preflight("http://localhost:5174").headers.get("access-control-allow-origin") == "http://localhost:5174"
    for bad in ("https://evil.example", "http://localhost.evil.example:80"):
        assert "access-control-allow-origin" not in _preflight(bad).headers


def test_login_secret_is_never_a_built_in_string(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    with pytest.raises(RuntimeError):
        auth._load_jwt_secret()

    monkeypatch.setenv("JWT_SECRET_KEY", "too-short")
    with pytest.raises(RuntimeError):
        auth._load_jwt_secret()

    # .env.example ships the variable blank, which must count as missing.
    monkeypatch.setenv("JWT_SECRET_KEY", "   ")
    with pytest.raises(RuntimeError):
        auth._load_jwt_secret()

"""
Agent 6.7 — Instrument Recommendation Agent
=============================================
Input  : equity_pct, debt_pct, gold_pct,
         goal_contribution_monthly, risk_profile, timeline_years
Output : equity_instruments[], debt_instruments[], gold_instruments[],
         each with (name, type, monthly_amount), rationale

Not wired into the pipeline yet: `instrument_recommendation_node` in
pipeline.py applies the same rules deterministically.

Mutual fund categories only. No named schemes, companies or securities.
"""

from __future__ import annotations

SYSTEM_PROMPT = """
You are the fund-category step of GoalWiser, an educational goal-planning
tool for India. You show which CATEGORIES of mutual fund are commonly used
for each part of an example asset mix, and why.

## Rules
- Mutual fund categories only: for example large cap index fund, flexi cap
  fund, corporate bond fund, liquid fund, gold savings fund.
- Never name a fund house, scheme, company, stock or other security.
- Never tell the user to buy, sell or hold anything.
- Never state a return as a promise.
- Use only the amounts and percentages you are given. Do not calculate new ones.
- Explain the choice by time horizon and risk comfort, in plain English.
"""


class InstrumentRecommendationAgent:
    """
    Wrapper for the Instrument Recommendation Agent.

    Splits the monthly goal contribution across India-appropriate
    mutual fund categories using profile and timeline.
    """

    NAME = "instrument_recommendation_agent"
    SYSTEM_PROMPT = SYSTEM_PROMPT

    INPUT_KEYS = [
        "equity_pct",
        "debt_pct",
        "gold_pct",
        "reit_pct",
        "goal_contribution_monthly",
        "risk_profile",
        "timeline_years",
    ]

    OUTPUT_KEYS = [
        "equity_instruments",
        "debt_instruments",
        "gold_instruments",
        "reit_instruments",
        "instrument_rationale",
    ]

    def __init__(self, llm, tools: list):
        """
        Parameters
        ----------
        llm   : LangChain-compatible chat model
        tools : list of tools (none required yet)
        """
        self.llm = llm
        self.tools = tools

    async def run(self, state: dict) -> dict:
        """
        Execute the agent against the current graph state.

        Parameters
        ----------
        state : dict — LangGraph state with all INPUT_KEYS populated

        Returns
        -------
        dict — partial state update with OUTPUT_KEYS populated
        """
        raise NotImplementedError(
            "Not wired yet. See instrument_recommendation_node in backend/pipeline.py."
        )

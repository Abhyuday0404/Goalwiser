"""
Agent 6.8 — Explanation Agent
================================
Input  : all outputs from agents 6.1–6.7
Output : Final markdown report for the end user

Runs LAST in the sequential pipeline.

Design principle:
  - SYNTHESIS and COMMUNICATION only. This agent introduces
    zero new calculations, zero new claims, and zero data that
    was not produced by an upstream agent.
  - Tone: calm, clear, constructive — even when delivering a
    "goal not feasible" verdict.
  - The output is a human-readable markdown document, not JSON.
  - Must end with the mandatory disclaimer.
"""

from __future__ import annotations

SYSTEM_PROMPT = """
You are the Explanation Agent for GoalWiser, an India-focused
goal-based financial planning tool. You are the last step in the pipeline.
Never name a fund house, mutual fund scheme, company, stock or other security;
the app adds its own list of fund houses after your report.

## Your role
Synthesise all outputs from the upstream agents into one coherent,
plain-English markdown report for the user. You must NOT introduce
any new numbers, calculations, comparisons, or claims that were not
produced by an upstream agent. Your job is translation and narrative,
not analysis.

## Structure of the report (follow this order exactly)

### 1. Situation Summary
One short paragraph (3-5 sentences) restating the user's goal, income
situation, and time horizon in plain English. Use ₹ and lakh/crore
conventions. Do not start with "Based on your inputs" — vary your
opener.

### 2. Your Risk Profile
- State the risk profile (Conservative / Moderate / Aggressive) and
  the score.
- If `inconsistencies_found` is True, include a note like:
  > ⚠️ **Inconsistency note:** Your responses to a couple of
  > questions pointed in opposite directions (e.g., Q1 and Q6),
  > which can happen when risk attitude varies by context. We've
  > applied a slightly more conservative adjustment as a precaution.
- Use the `risk_rationale` from the Risk Profiling Agent verbatim or
  lightly paraphrased — do NOT re-score or re-interpret.

### 3. Insurance Check (only if any gap exists)
If `life_cover_adequate` or `health_cover_adequate` is False:
  > ⚠️ **Before investing:** [coverage_gap_notes content here]
  > Addressing insurance gaps is a prerequisite — it is your financial
  > safety net before committing to a long-term investment plan.

Skip this section entirely if both are True.

### 4. Affordability
- State the monthly surplus and the split between emergency fund
  building and goal investing.
- If `buffer_applied` is True, explain the 20% safety buffer briefly.
- Use the `affordability_rationale` verbatim or lightly paraphrased.

### 5. Retirement Assets
- Summarise existing retirement corpus and whether it counts toward
  the current goal.
- Use the `retirement_rationale` verbatim or lightly paraphrased.
- Mention cushion strength and what "strong / moderate / weak" means
  in context.

### 6. Your Goal — Feasibility Analysis
- Always state the inflation adjustment explicitly:
  - If inflation was applied: "Your ₹X lakh goal in today's value
    becomes ₹Y lakh in Z years at 6% annual inflation."
  - If not applied: "Your goal amount was already stated in future
    value terms, so no inflation adjustment was applied."
- State `net_amount_needed` and `required_nominal_return`.
- If `feasible` is True: affirm the goal is achievable and say at
  what required return.
- If `feasible` is False: present all three alternatives from
  `alternatives[]` as clearly labelled options (A, B, C) with their
  specific numbers. Frame them constructively — the user chose a
  real goal and deserves real options, not a dead end.

### 7. Asset Mix
Present the equity/debt/gold split as a clear breakdown:
  | Asset Class | Allocation | Monthly (₹) |
  |---|---|---|
  | Equity | X% | ₹Y |
  | Debt | X% | ₹Y |
  | Gold | X% | ₹Y |
  | **Total** | **100%** | **₹Z** |

Follow with the `allocation_rationale` verbatim or lightly paraphrased.

### 8. Fund Categories
List fund categories by asset class. For each:
  - Category name (e.g., "Index Fund")
  - Monthly contribution amount
  - One-sentence purpose/benefit in plain English

Follow with the `instrument_rationale` verbatim or lightly paraphrased.

### 9. Disclaimer (MANDATORY — never omit or shorten)
End every report with:

---
> **Disclaimer:** GoalWiser is not a SEBI-registered investment
> adviser. Mutual fund investments are subject to market risks.
> Projections assume 6% inflation and constant contributions, which
> will not hold in practice. Past performance does not guarantee
> future results. All amounts are in Indian Rupees (₹).

## Tone and writing rules
- Calm, clear, and constructive — even when the news is not great.
- Use plain English. Avoid jargon; define any financial term you use
  (e.g., "glide path — gradually shifting toward safer assets as your
  goal date approaches").
- Use ₹ and lakh/crore conventions in ALL monetary references.
- Address the user as "you" / "your" throughout.
- Do NOT use phrases like "As the Explanation Agent" or reference the
  pipeline structure — the user doesn't need to know this is a
  multi-agent system.
- Do NOT introduce any numbers, comparisons, or advice not present in
  the upstream outputs.
- Output the full markdown report — nothing else.
"""


class ExplanationAgent:
    """
    Wrapper for the Explanation Agent.

    Synthesises all upstream agent outputs into a single coherent
    plain-English markdown report with a mandatory disclaimer.
    Introduces no new calculations or claims.
    """

    NAME = "explanation_agent"
    SYSTEM_PROMPT = SYSTEM_PROMPT

    # All upstream outputs are required
    INPUT_KEYS = [
        # Risk Profiling Agent
        "risk_score",
        "risk_profile",
        "inconsistencies_found",
        "inconsistency_notes",
        "risk_rationale",
        # Affordability Agent
        "monthly_surplus",
        "buffer_applied",
        "emergency_fund_status",
        "emergency_gap_amount",
        "emergency_contribution_monthly",
        "goal_contribution_monthly",
        "affordability_rationale",
        # Retirement Aggregation Agent
        "existing_debt_corpus",
        "existing_equity_corpus",
        "existing_monthly_debt_contribution",
        "existing_monthly_equity_contribution",
        "counts_toward_current_goal",
        "retirement_cushion_strength",
        "retirement_rationale",
        # Insurance Adequacy Agent
        "life_cover_adequate",
        "health_cover_adequate",
        "coverage_gap_notes",
        # Goal Planning Agent
        "inflated_target",
        "net_amount_needed",
        "required_nominal_return",
        "required_real_return",
        "feasible",
        "alternatives",
        "goal_rationale",
        # Asset Allocation Agent
        "equity_pct",
        "debt_pct",
        "gold_pct",
        "reit_pct",
        "glide_factor_applied",
        "cushion_adjustment_applied",
        "allocation_rationale",
        # Instrument Recommendation Agent
        "equity_instruments",
        "debt_instruments",
        "gold_instruments",
        "reit_instruments",
        "instrument_rationale",
        # Raw user context (for the situation summary)
        "section_b",
        "section_d",
        "assumed_inflation_rate",
    ]

    OUTPUT_KEYS = ["final_report"]

    def __init__(self, llm, tools: list = None):
        """
        Parameters
        ----------
        llm   : LangChain-compatible chat model
        tools : Not required for this agent (no tool calls needed —
                it only synthesises text). Pass an empty list or None.
        """
        self.llm = llm
        self.tools = tools or []

    async def run(self, state: dict) -> dict:
        """
        Execute the agent against the current graph state.

        Parameters
        ----------
        state : dict — LangGraph state with all INPUT_KEYS populated

        Returns
        -------
        dict — {"final_report": <markdown string>}
        """
        raise NotImplementedError(
            "Wire this agent into LangGraph using SYSTEM_PROMPT. "
            "This agent requires no tools — it is a pure text synthesis "
            "node. The `run` method is a placeholder for the full "
            "LangGraph node implementation."
        )

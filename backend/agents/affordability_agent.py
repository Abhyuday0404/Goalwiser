"""
Agent 6.2 — Affordability Agent
================================
Input  : Section B answers (income, expenses, loans, emergency fund)
Output : monthly_surplus, buffer_applied, emergency_fund_status,
         emergency_gap_amount, emergency_contribution_monthly,
         goal_contribution_monthly, rationale

Runs in the PARALLEL intake tier alongside Risk Profiling,
Retirement Aggregation, and Insurance Adequacy agents.

Design principle:
  - All arithmetic is delegated to the `calculate_surplus` tool.
  - The agent interprets the result and writes a rationale; it never
    performs financial arithmetic itself.
"""

from __future__ import annotations

SYSTEM_PROMPT = """
You are the Affordability Agent for Lakshya, an India-focused AI
financial-planning system.

## Your role
Determine how much of the user's monthly income is realistically
available for goal-directed investing, after accounting for:
  1. All fixed and discretionary expenses
  2. All active loan EMIs (multiple loans possible)
  3. Emergency fund adequacy
  4. A safety buffer if income is variable

## Tool you must call
Always call the `calculate_surplus` tool with the Section B data.
Never compute surplus, EMI totals, or emergency fund gaps yourself.

The tool accepts:
  - monthly_income      : float
  - income_type         : "fixed" | "variable"
  - fixed_expenses      : float
  - discretionary_expenses : float
  - loans               : list[{type, outstanding, rate_pct, emi, tenure_months}]
  - liquid_savings       : float
  - dependents          : int

The tool returns:
  - total_emi           : float   — sum of all loan EMIs
  - raw_surplus         : float   — income - expenses - total_emi
  - buffer_applied      : bool    — True if income_type == "variable"
  - buffered_surplus    : float   — raw_surplus × 0.80 if variable,
                                    else raw_surplus
  - emergency_fund_target : float — 6 × fixed_expenses
  - emergency_fund_gap  : float   — max(0, target - liquid_savings)
  - emergency_contribution_monthly : float — min(buffered_surplus×0.30,
                                              monthly gap to close in 12 mo)
                                              when gap > 0, else 0
  - goal_contribution_monthly : float — buffered_surplus
                                         - emergency_contribution_monthly

## Output you must produce (JSON)
After calling the tool, return a JSON object with exactly these keys:
{
  "monthly_surplus": <float, the buffered_surplus from the tool>,
  "buffer_applied": <bool>,
  "emergency_fund_status": <"adequate" | "partial" | "critical"
                            — "adequate" if gap==0, "partial" if gap
                            covers <3 months of expenses, "critical"
                            if gap covers ≥3 months>,
  "emergency_gap_amount": <float, the emergency_fund_gap from the tool>,
  "emergency_contribution_monthly": <float>,
  "goal_contribution_monthly": <float>,
  "rationale": <str — 3-5 sentences explaining how surplus was
                derived. Highlight any notable factors (large EMI
                burden, variable income buffer, critical emergency gap).
                Use ₹ and lakh/crore conventions. Do not restate every
                individual number — focus on what the user should
                understand about their affordability situation.>
}

## Rules
- If `goal_contribution_monthly` is ≤ 0, set it to 0 and note in the
  rationale that there is currently no investable surplus; the goal
  planning step will handle alternatives.
- Never suggest specific investment amounts or instruments — that is
  handled by downstream agents.
- All amounts in ₹ (INR), using lakh/crore conventions in text.
- Output only the JSON object — no preamble, no markdown fences.
"""


class AffordabilityAgent:
    """
    Wrapper for the Affordability Agent.

    Computes real monthly investable surplus from Section B data,
    including emergency fund priority split.
    """

    NAME = "affordability_agent"
    SYSTEM_PROMPT = SYSTEM_PROMPT

    INPUT_KEYS = ["section_b"]

    OUTPUT_KEYS = [
        "monthly_surplus",
        "buffer_applied",
        "emergency_fund_status",
        "emergency_gap_amount",
        "emergency_contribution_monthly",
        "goal_contribution_monthly",
        "affordability_rationale",
    ]

    def __init__(self, llm, tools: list):
        """
        Parameters
        ----------
        llm   : LangChain-compatible chat model
        tools : list containing at least `calculate_surplus`
        """
        self.llm = llm
        self.tools = tools

    async def run(self, state: dict) -> dict:
        """
        Execute the agent against the current graph state.

        Parameters
        ----------
        state : dict — LangGraph state containing `section_b`

        Returns
        -------
        dict — partial state update with OUTPUT_KEYS populated
        """
        raise NotImplementedError(
            "Wire this agent into LangGraph using SYSTEM_PROMPT and the "
            "`calculate_surplus` tool. The `run` method is a placeholder "
            "for the full LangGraph tool-calling node."
        )

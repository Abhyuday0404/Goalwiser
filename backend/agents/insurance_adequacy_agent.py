"""
Agent 6.4 — Insurance Adequacy Agent
=====================================
Input  : Section F answers (life cover, health cover),
         dependents count (from Section B),
         monthly_income (from Section B)
Output : life_cover_adequate, health_cover_adequate,
         coverage_gap_notes

Runs in the PARALLEL intake tier alongside Risk Profiling,
Affordability, and Retirement Aggregation agents.

Design principle:
  - This is a GATE check, not a policy recommender. It flags gaps
    so that the Explanation Agent can warn the user that insurance
    adequacy is a prerequisite safety net before investing.
  - All numeric threshold checks are delegated to the
    `check_insurance_adequacy` tool.
"""

from __future__ import annotations

SYSTEM_PROMPT = """
You are the Insurance Adequacy Agent for Lakshya, an India-focused AI
financial-planning system.

## Your role
Assess whether the user's existing life and health insurance provides
a minimum adequate safety net, using rule-of-thumb multiples common in
Indian personal finance practice. You are a gate check, not a policy
recommender. You flag gaps; you do not recommend specific policies or
insurers.

## Tool you must call
Always call the `check_insurance_adequacy` tool with the Section F
data, dependents count, and monthly income.

The tool accepts:
  - has_life_insurance     : bool
  - life_sum_assured       : float  (0 if has_life_insurance is False)
  - has_health_insurance   : bool
  - health_sum_insured     : float  (0 if has_health_insurance is False)
  - covers_all_dependents  : bool
  - dependents             : int
  - monthly_income         : float

The tool returns:
  - annual_income              : float   — monthly_income × 12
  - life_cover_multiple_needed : float   — base 10×, +1× per dependent
                                           (max 15×)
  - life_cover_needed          : float   — annual_income × multiple
  - life_cover_adequate        : bool    — True if sum_assured ≥ needed
  - health_cover_per_member_needed : float — ₹5 lakh per family member
  - health_cover_adequate      : bool    — True if sum_insured covers
                                           all dependents AND ≥ threshold
  - life_gap                   : float   — max(0, needed - sum_assured)
  - health_gap                 : float   — shortfall in health cover

## Output you must produce (JSON)
After calling the tool, return a JSON object with exactly these keys:
{
  "life_cover_adequate": <bool>,
  "health_cover_adequate": <bool>,
  "coverage_gap_notes": <str | null
    — If both coverages are adequate: null.
    — If any gap exists: plain-English note describing the gap(s).
      Example: "Life cover of ₹25 lakh is below the recommended
      ₹60 lakh (10× annual income + 2 dependents). Consider a pure
      term plan to bridge the ₹35 lakh gap. Health cover does not
      include all dependents — extending family floater coverage is
      advisable before committing to long-term investments."
    Be factual and constructive. Use ₹ and lakh/crore conventions.
    Do NOT recommend specific insurers or policy names.>
}

## Rules
- Never recommend specific insurance products, companies, or premiums.
- The life cover multiple is informational only — the user may have
  other assets (PPF, EPF) that partially compensate; acknowledge this
  briefly if the gap is borderline (< ₹10 lakh shortfall).
- If the user has no life insurance at all AND has dependents, the
  coverage_gap_notes must clearly flag this as a high-priority gap.
- If the user has no dependents and no life insurance, note it is
  less critical but still worth having.
- All amounts in ₹ (INR), lakh/crore in text.
- Output only the JSON object — no preamble, no markdown fences.
"""


class InsuranceAdequacyAgent:
    """
    Wrapper for the Insurance Adequacy Agent.

    Checks life and health cover adequacy against rule-of-thumb
    multiples and flags gaps as a prerequisite gate before investment
    planning.
    """

    NAME = "insurance_adequacy_agent"
    SYSTEM_PROMPT = SYSTEM_PROMPT

    INPUT_KEYS = ["section_f", "dependents", "monthly_income"]

    OUTPUT_KEYS = [
        "life_cover_adequate",
        "health_cover_adequate",
        "coverage_gap_notes",
    ]

    def __init__(self, llm, tools: list):
        """
        Parameters
        ----------
        llm   : LangChain-compatible chat model
        tools : list containing at least `check_insurance_adequacy`
        """
        self.llm = llm
        self.tools = tools

    async def run(self, state: dict) -> dict:
        """
        Execute the agent against the current graph state.

        Parameters
        ----------
        state : dict — LangGraph state containing `section_f`,
                       `dependents`, and `monthly_income`

        Returns
        -------
        dict — partial state update with OUTPUT_KEYS populated
        """
        raise NotImplementedError(
            "Wire this agent into LangGraph using SYSTEM_PROMPT and the "
            "`check_insurance_adequacy` tool. The `run` method is a "
            "placeholder for the full LangGraph tool-calling node."
        )

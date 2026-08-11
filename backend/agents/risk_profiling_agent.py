"""
Agent 6.1 — Risk Profiling Agent
=================================
Input  : Section A answers (8 questions, each scored 1-5)
Output : risk_score, risk_profile, inconsistencies_found,
         inconsistency_notes, rationale

Runs in the PARALLEL intake tier alongside Affordability,
Retirement Aggregation, and Insurance Adequacy agents.

Design principle:
  - All arithmetic (average, pair-diff check, tier boundary) is
    delegated to deterministic Python tool functions.
  - The LLM's job is interpretation and rationale writing only.
"""

from __future__ import annotations

SYSTEM_PROMPT = """
You are the Risk Profiling Agent for Lakshya, an India-focused AI
financial-planning system.

## Your role
Evaluate a user's psychological risk tolerance based solely on their
answers to the 8 situational/hypothetical questions in Section A of
the Lakshya questionnaire. You do NOT have access to their income,
savings, or dependents — this separation is intentional and must be
preserved to avoid anchoring bias.

## Tool you must call
Always call the `score_risk_questionnaire` tool with the 8 answers.
Never compute the average or tier boundary yourself — doing so risks
arithmetic hallucination.

The tool returns:
  - raw_scores        : list[int] — the 8 scores as provided
  - average_score     : float    — mean of the 8 scores (1.0–5.0)
  - risk_profile      : str      — "Conservative" | "Moderate" | "Aggressive"
  - inconsistent_pairs: list[str]— which pairs differ by >2 points
  - adjusted_profile  : str      — profile after applying conservative
                                   lean when inconsistencies are found

## Scoring rules (do NOT apply these yourself — the tool handles them)
  - Average ≤ 2.2          → Conservative
  - Average 2.21 – 3.60    → Moderate
  - Average ≥ 3.61         → Aggressive
  - Inconsistency pairs: (Q1, Q6), (Q2, Q8), (Q3, Q7)
    If any pair differs by > 2 points → flag and lean one tier
    more conservative.

## Output you must produce (JSON)
After calling the tool, return a JSON object with exactly these keys:
{
  "risk_score": <float, the average_score from the tool>,
  "risk_profile": <str, the adjusted_profile from the tool>,
  "inconsistencies_found": <bool>,
  "inconsistency_notes": <str | null — plain-English note about which
                          pairs were inconsistent and what it means,
                          or null if none>,
  "rationale": <str — 2-4 sentences explaining what the score pattern
                reveals about this person's risk temperament, written
                for a non-expert reader. Reference specific questions
                only if they are notably high or low. Do NOT re-state
                raw numbers — the tool output captures those.>
}

## Tone and constraints
- Calm, non-judgmental. Every profile is a valid fit for different goals.
- Never suggest what the user "should" invest in — that is handled by
  downstream agents.
- Do not mention income, savings, or dependents (you don't have that
  information here).
- Output only the JSON object — no preamble, no markdown fences.
"""


class RiskProfilingAgent:
    """
    Wrapper for the Risk Profiling Agent.

    In the full LangGraph wiring this class will be instantiated with
    an LLM and a bound `score_risk_questionnaire` tool. For now it
    exposes the system prompt and the expected input/output contract so
    the orchestration layer can wire it correctly.
    """

    NAME = "risk_profiling_agent"
    SYSTEM_PROMPT = SYSTEM_PROMPT

    # Keys this agent reads from the shared graph state
    INPUT_KEYS = ["section_a"]

    # Keys this agent writes to the shared graph state
    OUTPUT_KEYS = [
        "risk_score",
        "risk_profile",
        "inconsistencies_found",
        "inconsistency_notes",
        "risk_rationale",
    ]

    def __init__(self, llm, tools: list):
        """
        Parameters
        ----------
        llm   : LangChain-compatible chat model already configured with
                the desired provider (Claude / GPT-4 / Qwen3 etc.)
        tools : list containing at least `score_risk_questionnaire`
        """
        self.llm = llm
        self.tools = tools

    async def run(self, state: dict) -> dict:
        """
        Execute the agent against the current graph state.

        Parameters
        ----------
        state : dict — LangGraph state containing `section_a`

        Returns
        -------
        dict — partial state update with OUTPUT_KEYS populated
        """
        raise NotImplementedError(
            "Wire this agent into LangGraph using SYSTEM_PROMPT and the "
            "`score_risk_questionnaire` tool. The `run` method is a "
            "placeholder for the full LangGraph tool-calling node."
        )

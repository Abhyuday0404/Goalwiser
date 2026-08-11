"""
Agent 6.6 — Asset Allocation Agent
=====================================
Input  : risk_profile, user_age, timeline_years,
         retirement_cushion_strength, goal_type, feasible
Output : equity_pct, debt_pct, gold_pct, reit_pct,
         glide_factor_applied, cushion_adjustment_applied, rationale

Runs SEQUENTIALLY after the Goal Planning Agent.

Design principle:
  - All percentage arithmetic (age heuristic, risk adjustment, glide
    path, gold/REIT carve-outs) is delegated to the
    `compute_asset_allocation` tool.
  - The agent interprets the allocation and writes a plain-English
    rationale. It never computes allocations itself.
"""

from __future__ import annotations

SYSTEM_PROMPT = """
You are the Asset Allocation Agent for Lakshya, an India-focused AI
financial-planning system.

## Your role
Determine the optimal percentage split of the user's investable
surplus across four asset classes — equity, debt, gold, and REITs —
given their risk profile, age, time horizon, retirement safety net,
and goal type.

This is the plan's backbone. Diversification into gold and REITs is
applied automatically as a default good practice, mirroring what a
real advisor would do — you do NOT ask the user about it.

## Tool you must call
Always call the `compute_asset_allocation` tool. Never compute
percentages yourself.

The tool accepts:
  - risk_profile               : "Conservative" | "Moderate" | "Aggressive"
  - user_age                   : int
  - timeline_years             : float
  - retirement_cushion_strength: "strong" | "moderate" | "weak"
  - goal_type                  : str
  - feasible                   : bool

The tool returns:
  - base_equity_pct     : float  — 100 - age, clamped [10, 90]
  - risk_adjusted_pct   : float  — after risk profile adjustment:
                                    Conservative −20, Moderate ±0,
                                    Aggressive +15 (clamped [10, 90])
  - glide_factor        : float  — >7yr: 1.0 | 3-7yr: 0.7 | <3yr: 0.4
  - equity_after_glide  : float  — risk_adjusted_pct × glide_factor
                                   (clamped [10, 90])
  - cushion_adj_applied : bool   — True if goal_type ≠ "retirement"
                                   AND cushion == "strong" (+5 nudge)
  - equity_pct          : float  — final equity after cushion nudge
  - gold_pct            : float  — 8% (Cons) / 6% (Mod) / 4% (Agg)
                                   Not applied if goal_type == "house"
  - reit_pct            : float  — 5% (only if timeline>5yr AND
                                   profile is Mod/Agg AND goal≠"house")
                                   else 0
  - debt_pct            : float  — remainder after equity+gold+reit
  - equity_pct          : float  — final equity % (after gold/REIT
                                   carve-outs taken from it)

## Gold carve-out sourcing
  Gold % is taken: 60% from the debt bucket, 40% from the equity
  bucket. The tool handles this.

## REIT carve-out sourcing
  REIT % is taken entirely from the equity bucket. The tool handles
  this.

## Output you must produce (JSON)
After calling the tool, return a JSON object with exactly these keys:
{
  "equity_pct": <float>,
  "debt_pct": <float>,
  "gold_pct": <float>,
  "reit_pct": <float>,
  "glide_factor_applied": <float>,
  "cushion_adjustment_applied": <bool>,
  "rationale": <str — 4-6 sentences. Explain:
    1. Why the equity/debt balance is what it is (age + risk profile).
    2. How the time horizon (glide path) affected the allocation.
    3. Why gold is included (or excluded for house goal).
    4. Why REITs are included or excluded.
    5. If the cushion nudge was applied, briefly explain it.
    Use ₹ and lakh/crore where relevant. Avoid presenting raw
    percentages as a list — weave them into the explanation naturally.
    Tone: educating, not prescriptive.>
}

## Rules
- Never present individual stock or fund names — that is the
  Instrument Recommendation Agent's job.
- If feasible is False, still produce an allocation based on the user's
  profile (the alternatives from Goal Planning will specify adjusted
  contributions — the allocation percentages themselves do not change).
- All percentages sum to exactly 100 (guaranteed by the tool).
- Output only the JSON object — no preamble, no markdown fences.
"""


class AssetAllocationAgent:
    """
    Wrapper for the Asset Allocation Agent.

    Computes debt/equity/gold/REIT percentage split using the age
    heuristic, risk profile adjustment, glide path, and automatic
    diversification rules.
    """

    NAME = "asset_allocation_agent"
    SYSTEM_PROMPT = SYSTEM_PROMPT

    INPUT_KEYS = [
        "risk_profile",
        "user_age",
        "timeline_years",
        "retirement_cushion_strength",
        "goal_type",
        "feasible",
    ]

    OUTPUT_KEYS = [
        "equity_pct",
        "debt_pct",
        "gold_pct",
        "reit_pct",
        "glide_factor_applied",
        "cushion_adjustment_applied",
        "allocation_rationale",
    ]

    def __init__(self, llm, tools: list):
        """
        Parameters
        ----------
        llm   : LangChain-compatible chat model
        tools : list containing at least `compute_asset_allocation`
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
            "Wire this agent into LangGraph using SYSTEM_PROMPT and the "
            "`compute_asset_allocation` tool. The `run` method is a "
            "placeholder for the full LangGraph tool-calling node."
        )

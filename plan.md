Good — that's a meaningful scope change, so let's update the design principle first, then lay out the full phased plan around it.

## Design update: Individual stock recommendations, all profiles

Previously restricted to Aggressive + >7yr horizon only. Now:

| Risk Profile | Stock category allowed |
|---|---|
| Conservative | Large-cap, blue-chip, dividend-paying stocks only (e.g., established index constituents with low volatility history) — small allocation, capped low (~5-10% of equity bucket) |
| Moderate | Large-cap + select Flexi-cap stocks — moderate allocation (~15-20% of equity bucket) |
| Aggressive | Full range: large/mid/small-cap, sector-specific — larger allocation (~30-40% of equity bucket), same as before |

This means the Instrument Recommendation Agent needs a genuinely new reasoning branch (stock *category filtering* by risk profile, not a blanket allow/deny), and your data source needs to support filtering stocks by market-cap category and volatility — worth confirming your IndianAPI/NSE-BSE MCP tool returns this (most do, via market-cap or index-membership fields).

---

## Full phased build plan (14 weeks, updated)

### Phase 1 — Foundation (Weeks 1-2)
- Finalize SQLite DB schema (`backend/goalwiser.db` via SQLAlchemy async/aiosqlite), repo structure, agent framework (LangGraph) setup
- Set up Ollama with `qwen3:4b` for dev, confirm tool-calling works (`ollama show qwen3:4b`)
- Write Section A risk-scoring function + unit tests
- Write Affordability calculation function (surplus, emergency gap) + unit tests
- Define 3-4 test personas with hand-calculated expected outputs
- **Owner:** Person A (calc functions), Person D (repo/framework/SQLite DB setup)

### Phase 2 — Core calculation engine (Weeks 3-5)
- Retirement Asset Aggregation logic (EPF/PPF/NPS)
- Goal Planning feasibility + inflation logic
- Asset Allocation logic (age heuristic, risk adjustment, glide path, gold/REIT carve-out)
- **New:** Stock-category allocation logic — define the equity-bucket sub-split (stocks vs. mutual funds) per risk profile, since stocks are now part of every profile's mix, not just Aggressive's
- All functions covered by unit tests against personas
- **Owner:** Person A (Goal Planning), Person B (Retirement + Allocation)

### Phase 3 — Agent wiring (Weeks 6-8)
- Wrap tested functions as LangGraph tools
- Wire Risk Profiling, Affordability, Retirement Aggregation, Insurance Adequacy as parallel nodes
- Wire Goal Planning → Asset Allocation as sequential nodes
- **Instrument Recommendation Agent — now with expanded scope:**
  - Mutual fund category matching (as before)
  - **New:** Stock recommendation logic per profile — query NSE/BSE MCP tool for large-cap/blue-chip lists for Conservative, add Flexi-cap for Moderate, full range for Aggressive
  - Tax-efficiency reasoning (PPF/SGB/80C logic, as before)
- Explanation Agent synthesis, tested end-to-end with mocked upstream outputs
- **Owner:** Person C (Instrument Recommendation + data sourcing — this phase just got bigger, flag this to your team now)

### Phase 4 — Expanded scope (Weeks 9-10)
- Insurance Adequacy Agent
- Detailed loan schedule in Affordability Agent
- Lumpsum inflows + loan-financed-goal percentage in Goal Planning Agent
- **Stock recommendation validation:** test that Conservative profiles never receive small-cap/sector stocks, and Aggressive still gets full range — this is a correctness-critical test given the new scope, worth a dedicated test suite
- Full pipeline test with all 8 agents end-to-end

### Phase 5 — Frontend + intake (Weeks 11-12)
- Onboarding form (Sections A, B, C, D, F, G)
- Dashboard displaying the final report, now showing stock picks alongside fund picks for all profiles (not just Aggressive) — update UI copy/layout accordingly
- Connect frontend → backend → full pipeline, test with real form submissions

### Phase 6 — Testing & polish (Weeks 13-14)
- Run all personas through the full live system
- Edge cases: zero/negative surplus, infeasible goals, inconsistent risk answers, no existing retirement assets, missing insurance
- **New edge case to test:** a Conservative profile with a very short timeline — confirm the system still keeps stock exposure minimal/appropriate even with the new stock-recommendation capability, since this is exactly the kind of case where an over-eager recommendation would be inappropriate
- UI polish
- Demo script rehearsal
- Final report writing — **explicitly document the stock-recommendation-for-all-profiles decision** as a deliberate, risk-calibrated design choice in your report, not a relaxation of caution, since this is the one place your project now edges closer to individual-security advice and evaluators may ask about it

---


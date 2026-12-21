> **Historical document.** Describes an earlier version that included stock and product suggestions, a market ticker and a portfolio tracker. These were removed. See README.md.

# An Agentic AI System for Goal-Based Financial Planning in the Indian Market

## Project Description

---

## 1. Abstract

This project is a multi-agent AI system that helps individuals plan for specific
financial goals — buying a house, funding a child's education, building a
retirement corpus — by reasoning across their real affordability, existing
savings, psychological risk tolerance, insurance coverage, and India-specific
tax and inflation dynamics. Rather than applying a single generic rule
("invest 15% of your income"), the system employs eight specialized AI
agents, each responsible for one dimension of financial reasoning, working
together in a coordinated pipeline to produce a grounded, explainable, and
actionable investment plan. Every recommendation is traceable to specific
inputs and calculations, and the system explicitly defers final decisions to
a human — positioning it as a decision-support and financial-literacy tool
rather than an autonomous investment advisor.

---

## 2. Problem Statement

Personal financial planning tools available today fall into two unsatisfying
categories. The first is the **static calculator** — a SIP (Systematic
Investment Plan) calculator or retirement estimator that takes a goal amount
and timeline and returns a single required monthly investment figure. These
tools ignore whether the user can actually afford that amount, whether
inflation has been correctly applied, whether the user's existing retirement
savings (EPF, PPF, NPS) already contribute toward the goal, and whether the
user's stated risk appetite is one they can genuinely bear given their life
circumstances. The second category is the **generic robo-advisor**, which
typically optimizes for a portfolio in the abstract without grounding its
recommendation in a specific, feasibility-checked goal, and rarely accounts
for country-specific instruments, tax rules, or a user's non-negotiable
prerequisites like adequate insurance coverage.

The result is a widening gap between what people are told to do with their
money and what is actually realistic and appropriate for their situation —
a gap that a real, professional financial advisor closes through structured,
multi-step reasoning, but which most people cannot afford access to.

---

## 3. Objectives

1. Design and implement a multi-agent AI pipeline that mirrors the reasoning
   process of a professional financial planner, decomposed into discrete,
   auditable stages.
2. Ensure every numerical output (surplus, feasibility, allocation) is
   produced by deterministic, testable calculation logic — with AI agents
   responsible for interpretation, judgment, and communication, not
   arithmetic.
3. Ground every recommendation in real, India-specific financial
   instruments, tax rules, and regulatory context (EPF, PPF, NPS, SGB,
   Section 80C/80CCD, RBI/SEBI/PFRDA/EPFO-governed products).
4. Build in explicit human-in-the-loop safeguards, given the sensitivity
   and regulatory context of financial guidance.
5. Validate the system's design against a real-world financial-advisory
   client intake process to ensure the questions asked and factors
   considered reflect actual professional practice, not assumptions.
6. Demonstrate genuine agentic behavior — planning, tool use, and
   inter-agent reasoning — rather than a single large-language-model
   prompt wrapped in a chat interface.

---

## 4. Why This Requires Agentic AI (Not a Simple Chatbot or Calculator)

A single-model chatbot answering financial questions conversationally would
not be sufficient for this problem, for several concrete reasons:

- **Multi-step, interdependent reasoning.** Determining whether a goal is
  feasible requires first knowing real surplus (which depends on income,
  expenses, and loan obligations), then existing retirement assets (which
  may or may not count toward the goal depending on its type), then
  inflation-adjusted target amount, then a feasibility check against
  risk-appropriate return expectations. Each step depends on the output of
  a prior step — this is a planning and orchestration problem, not a
  single-turn question-answering problem.
- **Reconciling conflicting signals.** A user's stated risk tolerance
  (psychological) and their actual risk capacity (financial circumstances)
  frequently diverge, and the system must reason about which should
  dominate, and explain why — a judgment call, not a lookup.
- **Tool use over live and structured data.** Real instrument
  recommendations require querying external data sources (mutual fund
  categories, FD rates) rather than being generated from a language
  model's internal knowledge, which would risk hallucinated fund names or
  outdated rates.
- **Specialized, separable expertise.** Insurance adequacy, retirement
  asset aggregation, and tax-efficient instrument selection are distinct
  domains of reasoning best handled by separate, narrowly-scoped agents
  rather than one prompt trying to hold all of this context and logic
  simultaneously.
- **Explainability as a first-class requirement.** Financial
  recommendations must be auditable — a synthesis agent that can trace and
  articulate *why* a decision was made, citing the specific upstream
  agent outputs, is fundamentally different from a single model asked to
  "explain your reasoning" after the fact.

---

## 5. System Architecture

### 5.1 High-level pipeline

```
User Questionnaire (risk, income, retirement, goals, insurance, inflows)
        |
[Parallel agent tier — no interdependencies]
Risk Profiling | Affordability | Retirement Aggregation | Insurance Adequacy
        |
Goal Planning Agent (feasibility, inflation, lumpsum inflows, loan financing)
        |
Asset Allocation Agent (debt / equity / gold / REIT split + glide path)
        |
Instrument Recommendation Agent (FD, mutual fund category, gold, REIT picks)
        |
Explanation Agent (synthesizes everything into a plain-English report)
        |
Human Review (the system never acts autonomously)
```

### 5.2 The eight agents

| # | Agent | Responsibility |
|---|---|---|
| 1 | Risk Profiling Agent | Interprets 8 situational risk-tolerance questions into a Conservative/Moderate/Aggressive profile, checking for internal inconsistency |
| 2 | Affordability Agent | Calculates real monthly investable surplus from income, expenses, and loan obligations; prioritizes emergency-fund adequacy |
| 3 | Retirement Asset Aggregation Agent | Aggregates EPF, PPF, NPS (and VPF/Superannuation where applicable) into existing debt/equity corpus and contribution figures; applies a three-way NPS treatment rule (grow_untouched / avoid_unless_shortfall / not_applicable) to determine whether NPS balance counts toward the current goal's corpus |
| 4 | Insurance Adequacy Agent | Checks life and health insurance coverage against adequacy thresholds, flagging protection gaps before investment planning proceeds |
| 5 | Goal Planning Agent | Applies inflation adjustment, subtracts existing savings/lumpsum inflows/loan-financed portions, and determines goal feasibility against risk-appropriate return expectations |
| 6 | Asset Allocation Agent | Determines a debt/equity/gold/REIT allocation using an age-based heuristic, risk-profile adjustment, a timeline-based glide path, and automatic diversification |
| 7 | Instrument Recommendation Agent | Maps allocation percentages to real, category-appropriate financial instruments, applying India-specific tax-efficiency reasoning |
| 8 | Explanation Agent | Synthesizes all upstream agent outputs into one coherent, plain-English report for the end user, introducing no new claims |

Agents 1-4 operate independently and are executed concurrently; agents 5-8
form a sequential chain, each depending on the outputs of those before it.

### 5.3 Design principles

- All arithmetic (surplus calculation, inflation adjustment, return-solving,
  allocation percentages) is implemented as deterministic Python functions
  called by agents as tools — language models are never relied upon to
  perform financial arithmetic directly, which avoids the arithmetic
  hallucination failure mode common in LLM-based financial applications.
- Risk tolerance is assessed through purely situational, hypothetical
  scenarios, deliberately separated from any financial detail, to avoid
  self-assessment bias and anchoring.
- **NPS asset-liability matching.** The system does not treat all existing
  savings as a flat pool to subtract from a goal's required corpus.
  Instead, the Retirement Asset Aggregation Agent applies a three-way
  rule based on real PFRDA withdrawal regulations:
  - *grow_untouched* — when the goal is retirement itself, or its timeline
    outlasts the user's retirement age, the NPS corpus is left to compound
    to maturity (60% tax-free lump sum + 40% annuity). It counts toward the
    goal corpus without triggering withdrawal.
  - *avoid_unless_shortfall* — for education, marriage, and house goals
    (the only categories PFRDA permits partial withdrawal for, capped at 25%
    of own contributions, max 3 times over the account's life, after 3 years),
    the system defaults to *not* counting NPS unless the Goal Planning Agent
    identifies a shortfall that no other funding path can close — mirroring
    the caution a professional advisor would apply.
  - *not_applicable* — for goal types ineligible for partial withdrawal
    (car, vacation, emergency fund, etc.) or when retirement is ≤ 5 years
    away, NPS is excluded from goal funding entirely and reported for
    context only. This distinction matters because most basic financial
    calculators treat all existing assets as equally liquid; this system
    does not.
- Diversification into gold and REITs is applied automatically by the
  system as a matter of sound portfolio construction practice, rather than
  left to the user to request — mirroring how a professional advisor
  operates.
- All instrument recommendations are grounded in externally retrieved data
  (mutual fund categories, FD rates) rather than generated from a
  language model's parametric knowledge.
- **FD rate storage.** FD rates are stored in an SQLite `fd_rates`
  table with one row per (bank_name, tenure_months) combination. Rows
  are upserted (not appended) on each weekly refresh — this is a
  current-snapshot design, not a history log, because the Instrument
  Recommendation Agent only needs today's best rate for a given tenure.
  A `last_updated` column provides transparency without the schema
  overhead of a full audit trail. The module falls back to embedded
  static estimates when the database is unreachable, ensuring
  demo-day resilience.
- The system is explicitly framed, in both its outputs and its
  documentation, as an educational/decision-support tool, not a licensed
  investment advisory product — every report concludes with this
  disclaimer.

---

## 6. Data Sources

| Data need | Source |
|---|---|
| Stock and analyst data | NSE/BSE-focused MCP server (IndianAPI-powered) |
| Mutual fund categories | IndianAPI "All Mutual Funds" endpoint (category-level, not performance-based) |
| Fixed deposit rates | SQLite `fd_rates` table — one row per (bank, tenure), refreshed weekly via `upsert_fd_rates()`. Falls back to static estimates when DB is unreachable (demo/dev safety net). |
| PPF/EPF interest rates | RBI/EPFO official announcements (updated quarterly) |
| Sovereign Gold Bond details | RBI SGB issue schedule |

Given the rate-limited and community-maintained nature of some of these
sources, the system caches retrieved data locally rather than depending on
live API availability for its core demonstration.

---

## 7. Validation Against Real-World Practice

To ensure the project's scope and question design reflect genuine financial
planning practice rather than assumptions made in isolation, the
questionnaire and agent responsibilities were cross-checked against an
actual client data-collection form used by a financial advisory firm. This
process confirmed alignment on core categories (income, expenses, assets,
goals, retirement holdings) and directly informed three additions to the
original design: an Insurance Adequacy Agent, a detailed per-loan tracking
model in the Affordability Agent, and explicit handling of lumpsum future
inflows and loan-financed goal portions within the Goal Planning Agent.

The broader architectural pattern used in this project — statistical/rule-
based triggers combined with LLM-based multi-agent deliberation for
financial reasoning — is additionally consistent with recent published
research, including a Bank for International Settlements study on
multi-agent anomaly detection in financial markets and an academic
proof-of-concept ("AgenticAITA") applying a similar trigger-and-deliberate
agent architecture to trading decisions, lending further credibility to
the architectural choices made here.

---

## 8. Technology Stack

- **Agent orchestration:** LangGraph, modeling the pipeline as a state
  machine with concurrent nodes for the parallel intake tier, sequential
  reasoning chain, and Server-Sent Events (SSE) streaming
- **Unified Projection Engine:** Deterministic, single-source-of-truth mathematical
  engine calculating multi-year compounding, cash accumulation, milestone goal
  deductions, and exact instrument sum reconciliation
- **Language models:** Qwen3.5 4B running locally via Ollama, selected
  for reliable tool-calling behavior at low VRAM (~3 GB); all agents
  run entirely offline with zero external API dependency
- **Backend:** FastAPI with async routes, JWT user authentication, and SQLite persistence
- **Database:** SQLite (via async SQLAlchemy & aiosqlite), storing user
  profiles, goals, questionnaire responses, generated plans, and FD rates
- **Frontend:** React (Vite, Tailwind CSS, Shadcn Recharts, Lucide Icons), providing
  an 8-step intake flow, Obsidian dark/light theming, and an interactive executive dashboard
- **Testing:** Automated pytest suite (`test_integration_surplus_and_roadmap.py`)
  enforcing strict mathematical monotonicity and allocation reconciliation

---

## 9. Scope Boundaries

**In scope:**
- Single-goal & multi-milestone planning flow with full feasibility, allocation, and
  instrument recommendation reasoning
- Insurance adequacy gating before investment planning proceeds
- Loan-financed goal portions and known lumpsum future inflows
- India-specific tax and instrument reasoning throughout (EPF, PPF, NPS, SGB, Sec 80C/80CCD)
- Dynamic categorical fund and instrument allocations strictly reconciled to monthly surplus

**Explicitly out of scope, and documented as future work:**
- Real brokerage or bank account integration and trade execution
- Full insurance policy recommendation (the system checks adequacy only)
- Live, continuously streaming tick-level market data
- Multi-goal prioritization and trade-off resolution across simultaneous
  goals
- Periodic or life-event-triggered automatic re-planning

---

## 10. Expected Outcomes

A working system that, given a completed questionnaire, produces a
feasibility-checked, inflation-aware, insurance-gated, India-specific
investment plan with a clear, auditable explanation — demonstrated across a
broad set of representative user personas (a straightforward feasible case,
an infeasible goal requiring alternatives, a case with internally
inconsistent risk answers, a case with an insurance coverage gap, and a case
involving loan financing and future lumpsum inflows). The project demonstrates
genuine multi-agent planning, mathematical rigor, and human-in-the-loop design
in a domain with real, well-documented commercial and social value.

---

## 11. Ethical and Regulatory Considerations

Because investment advice is a regulated activity in India (governed by
SEBI, among other bodies), the system is deliberately scoped and
communicated as an educational and decision-support tool rather than a
licensed advisory product. This is reflected in concrete design choices:
mutual fund recommendations remain at the category level rather than
naming specific "best" funds, individual stock recommendations for
Conservative and Moderate profiles are only available for long-horizon
goals and are capped as a fraction of the equity allocation (reinforcing
that they are a secondary, higher-risk component rather than the core
strategy), and every generated report includes an explicit disclaimer
recommending consultation with a qualified financial advisor for
significant decisions. The system's human-in-the-loop design ensures no
recommendation is ever acted upon autonomously.

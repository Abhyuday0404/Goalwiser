> **Historical document.** Describes an earlier version that included stock and product suggestions, a market ticker and a portfolio tracker. These were removed. See README.md.

# GoalWiser (Lakshya) — Comprehensive System Engineering & Architecture Report

> **Project Title:** GoalWiser (Lakshya) — An Agentic AI System for Goal-Based Financial Planning in the Indian Market  
> **System Classification:** Multi-Agent Decision-Support & Financial Strategy Platform  
> **Generated:** August 2026  
> **Status:** Production-Ready & Verified  

---

## Table of Contents

1. [Executive Summary & Problem Statement](#1-executive-summary--problem-statement)
2. [Multi-Agent System Architecture](#2-multi-agent-system-architecture)
   - [Graph Topology & Execution Flow](#graph-topology--execution-flow)
   - [Detailed Specifications of the 8 Agents](#detailed-specifications-of-the-8-agents)
3. [Mathematical Framework & Indian Regulatory Logic](#3-mathematical-framework--indian-regulatory-logic)
   - [Inflation & Goal Value Modeling](#inflation--goal-value-modeling)
   - [Affordability & Cashflow Mechanics](#affordability--cashflow-mechanics)
   - [Retirement Holdings & PFRDA Regulation Rules](#retirement-holdings--pfrda-regulation-rules)
   - [Insurance Adequacy & Safety Gating](#insurance-adequacy--safety-gating)
   - [Realistic Asset Returns vs. Artifact Ceilings](#realistic-asset-returns-vs-artifact-ceilings)
4. [Single Source of Truth & Allocation Integrity](#4-single-source-of-truth--allocation-integrity)
   - [Surplus Unification (`gcm`)](#surplus-unification-gcm)
   - [Exact Instrument Sum Reconciliation](#exact-instrument-sum-reconciliation)
   - [Safe UI State Display](#safe-ui-state-display)
5. [Unified Financial Projection Engine](#5-unified-financial-projection-engine)
   - [Canonical Compounding Math](#canonical-compounding-math)
   - [Year-on-Year Institutional Roadmap Ledger](#year-on-year-institutional-roadmap-ledger)
   - [Milestone Outflows & Capital Deductions](#milestone-outflows--capital-deductions)
6. [Backend Engineering & API Architecture](#6-backend-engineering--api-architecture)
   - [FastAPI & SSE Streaming](#fastapi--sse-streaming)
   - [Authentication, Security & Persistence](#authentication-security--persistence)
   - [Live Market Data & Diagnostic Feeds](#live-market-data--diagnostic-feeds)
   - [Automated Testing & Regression Suite](#automated-testing--regression-suite)
7. [Frontend Architecture & UI/UX Design System](#7-frontend-architecture--uiux-design-system)
   - [Design Aesthetics (Charcoal Obsidian & Emerald)](#design-aesthetics-charcoal-obsidian--emerald)
   - [Intake Questionnaire Architecture](#intake-questionnaire-architecture)
   - [Command Center Dashboard](#command-center-dashboard)
8. [Complete File-by-File Codebase Inventory](#8-complete-file-by-file-codebase-inventory)
9. [Ethical, Legal & SEBI Regulatory Boundaries](#9-ethical-legal--sebi-regulatory-boundaries)
10. [Recent Fixes, Enhancements & Verification Log](#10-recent-fixes-enhancements--verification-log)

---

## 1. Executive Summary & Problem Statement

Modern retail financial tools in India suffer from a structural bifurcation:
1. **Static Calculators:** SIP and retirement calculators that model return in isolation, ignoring whether the user can actually afford the monthly contribution, whether inflation is compounded properly, whether existing retirement holdings (EPF, PPF, NPS) already cover the requirement, and whether catastrophic liabilities are mitigated through adequate insurance.
2. **Generic Robo-Advisors:** Algorithmic platforms that optimize abstract risk-return curves without grounding their outputs in specific Indian instruments (SGB, PPF, VPF, NPS), real-world tax rules (Sections 80C, 80CCD, 10(12A)), or client-specific goal timelines.

**GoalWiser (Lakshya)** solves this by architecting a coordinated, 8-agent AI planning system powered by **LangGraph**, **Ollama (local Qwen3.5)**, **FastAPI**, and **React**. The system decomposes financial planning into specialized, deterministic reasoning steps, ensuring that:
- Every numerical output is derived through deterministic, testable Python formulas.
- AI agents handle qualitative reasoning, contextual trade-offs, and plain-English narrative translation.
- Human review is strictly preserved as the final step.

---

## 2. Multi-Agent System Architecture

### Graph Topology & Execution Flow

The system employs a two-tier hybrid execution graph built on LangGraph:

```
                          ┌───────────────────────────┐
                          │    Client Questionnaire   │
                          └─────────────┬─────────────┘
                                        │
           ┌────────────────────────────┼────────────────────────────┐
           │                            │                            │
           ▼                            ▼                            ▼
┌────────────────────┐       ┌────────────────────┐       ┌────────────────────┐
│   Tier 1 (Node 1)  │       │   Tier 1 (Node 2)  │       │   Tier 1 (Node 3)  │
│   Risk Profiling   │       │   Affordability    │       │     Retirement     │
│       Agent        │       │       Agent        │       │    Aggregation     │
└──────────┬─────────┘       └──────────┬─────────┘       └──────────┬─────────┘
           │                            │                            │
           └────────────────────────────┼────────────────────────────┘
                                        │
                                        ▼
                             ┌────────────────────┐
                             │   Tier 1 (Node 4)  │
                             │ Insurance Adequacy │
                             │       Agent        │
                             └──────────┬─────────┘
                                        │
                                        ▼
                             ┌────────────────────┐
                             │   Tier 2 (Node 5)  │
                             │   Goal Planning    │
                             │       Agent        │
                             └──────────┬─────────┘
                                        │
                                        ▼
                             ┌────────────────────┐
                             │   Tier 2 (Node 6)  │
                             │  Asset Allocation  │
                             │       Agent        │
                             └──────────┬─────────┘
                                        │
                                        ▼
                             ┌────────────────────┐
                             │   Tier 2 (Node 7)  │
                             │     Instrument     │
                             │   Recommendation   │
                             └──────────┬─────────┘
                                        │
                                        ▼
                             ┌────────────────────┐
                             │   Tier 2 (Node 8)  │
                             │ Explanation Agent  │
                             │   (Synthesis)      │
                             └──────────┬─────────┘
                                        │
                                        ▼
                             ┌────────────────────┐
                             │  Interactive User  │
                             │  Report Dashboard  │
                             └────────────────────┘
```

### Detailed Specifications of the 8 Agents

#### 1. Risk Profiling Agent
- **Input:** 8 psychometric situational questions (scale 1–5) covering loss aversion, volatility tolerance, certainty bias, and behavioral responses to market drops.
- **Engine:** Evaluates raw average score ($1.00 - 5.00$) and checks paired contradictions: $(Q1, Q6)$, $(Q2, Q8)$, $(Q3, Q7)$.
- **Logic:** Flags inconsistency if paired answers diverge by $>2$ points, automatically leaning to a more conservative tier as a safety buffer.
- **Profiles:** Conservative ($\le 2.20$), Moderate ($2.21 - 3.60$), Aggressive ($> 3.60$).

#### 2. Affordability Agent
- **Input:** Monthly salary/business income, income stability type (`fixed` vs. `variable`), fixed living expenses, discretionary spending, outstanding debt details (Home, Car, Personal, Education loans with tenure and EMI), and liquid cash reserves.
- **Logic:**
  - Applies a 20% safety haircut if income is marked `variable`.
  - Calculates mandatory Emergency Fund target ($6 \times \text{fixed monthly expenses}$).
  - Automatically diverts up to 30% of monthly surplus to close any emergency reserve gap over a 12-month window.
  - Outputs `goal_contribution_monthly` (`gcm`) as the single source of truth for all downstream investing.

#### 3. Retirement Asset Aggregation Agent
- **Input:** Current EPF balance & contributions (employee + employer), PPF balance & annual deposits, NPS balance & allocation choice (`Auto` vs. `Active`), VPF, Superannuation, and other assets.
- **PFRDA Regulation Engine:** Evaluates withdrawal rules based on target goal type:
  - Retirement goals: Counts holdings 100% towards the corpus.
  - Non-retirement goals (Education, House): Enforces PFRDA Section 10(12B) rules (NPS locked until age 60; allows max 25% partial withdrawal under emergency/education criteria).

#### 4. Insurance Adequacy Agent
- **Benchmark Guidelines:**
  - Life Insurance Sum Assured $\ge 10 \times \text{annual income} + \text{total outstanding debt liabilities}$.
  - Health Insurance Sum Insured $\ge ₹5\text{–}10\text{ Lakhs base} + ₹5\text{ Lakhs per dependent}$.
- **Gating Function:** Flags protection gaps as mandatory prerequisites before aggressive investment compounding is recommended.

#### 5. Goal Planning Agent
- **Input:** Goal name/type, target amount in today's rupees, timeline (years), existing goal-earmarked savings, loan-financing percentage, and scheduled lumpsum inflows.
- **Math Engine:**
  - Compounds target amount at 6% CPI inflation: $\text{FV} = \text{PV} \times (1 + 0.06)^t$.
  - Subtracts loan-financed amounts and future lumpsum inflows.
  - Solves for required nominal return within realistic market bounds ($0\% - 25\%$).
  - Determines plan feasibility against maximum realistic risk-profile return caps (Conservative: 8%, Moderate: 11%, Aggressive: 14%).

#### 6. Asset Allocation Agent
- **Heuristic & Glide Path:**
  - Base equity derived from age: $\text{Base Equity} = \max(10, \min(90, 100 - \text{Age}))$.
  - Adjusted for Risk Profile (+15% for Aggressive, -20% for Conservative).
  - Glide Path reduction for short timelines ($<3\text{ yrs}: 0.4\times$, $3\text{–}7\text{ yrs}: 0.7\times$, $>7\text{ yrs}: 1.0\times$).
  - Gold carve-out (4%–8%) and REIT carve-out (4%–5% for timelines $>5$ years).
  - Outputs exact percentage weights summing to $100\%$.

#### 7. Instrument Recommendation Agent
- **Indian Market Mapping:**
  - **Equity:** Nifty 50 Index Funds, Flexi Cap Funds, Large & Mid Cap Funds.
  - **Debt:** Corporate Bond Funds, Banking & PSU Funds, High-Yield Bank FDs, Target Maturity Funds.
  - **Gold:** Sovereign Gold Bonds (SGB) for $\ge 6$ yr horizons, Gold ETFs for shorter tenures.
  - **REITs:** Public Indian commercial real estate trusts (Embassy, Nexus, Mindspace).
- **Exact Sum Reconciliation:** Allocates the exact monthly surplus (`gcm`) across instruments down to the single rupee.

#### 8. Explanation Agent (Synthesis Node)
- **Role:** Translates all upstream structured JSON payloads into a cohesive, motivating, executive Markdown advisory report.
- **Zero Hallucination Constraint:** Restricted strictly to synthesis; prohibited from inventing new figures or overriding upstream mathematical formulas.

---

## 3. Mathematical Framework & Indian Regulatory Logic

### Inflation & Goal Value Modeling
Goal targets are inflation-adjusted using the compound interest model:
$$\text{Inflated Target (FV)} = \text{Goal Amount (PV)} \times (1 + r_{\text{cpi}})^t$$
where $r_{\text{cpi}} = 0.06$ (6.0% annual inflation benchmark).

Net goal capital needed after deductions:
$$\text{Net Needed} = \max\left(0, \text{FV} - \text{Existing Savings} - (\text{PV} \times \text{Loan \%}) - \sum \text{Lumpsum Inflows}\right)$$

### Affordability & Cashflow Mechanics
$$\text{Raw Surplus} = \text{Monthly Income} - \text{Fixed Expenses} - \text{Discretionary Expenses} - \sum \text{Loan EMIs}$$
$$\text{Buffered Surplus} = \begin{cases} \text{Raw Surplus} \times 0.80 & \text{if Income is Variable} \\ \text{Raw Surplus} & \text{if Income is Fixed} \end{cases}$$
$$\text{Emergency Gap} = \max(0, (6 \times \text{Fixed Expenses}) - \text{Liquid Savings})$$
$$\text{Emergency Allocation} = \min(\text{Buffered Surplus} \times 0.30, \text{Emergency Gap} / 12)$$
$$\text{Goal Contribution Monthly (gcm)} = \max(0, \text{Buffered Surplus} - \text{Emergency Allocation})$$

### Retirement Holdings & PFRDA Regulation Rules
- **NPS Tax-Free Lump Sum (Section 10(12A)):** Upon reaching age 60, up to 60% of the accumulated NPS corpus can be withdrawn 100% tax-free.
- **Mandatory Annuity (PFRDA):** The remaining 40% must be converted into a life annuity for regular pension payouts.
- **Early Partial Withdrawal (Section 10(12B)):** Capped at 25% of employee contributions for critical life milestones (higher education, marriage, medical emergencies).

### Insurance Adequacy & Safety Gating
- **Life Cover Threshold:** $\text{Target Life Cover} = (10 \times \text{Annual Gross Income}) + \text{Total Outstanding Debt}$.
- **Health Cover Threshold:** $₹10\text{ Lakhs base} + ₹5\text{ Lakhs} \times (\text{Dependents} - 1)$.

### Realistic Asset Returns vs. Artifact Ceilings
Historical long-term Indian market CAGR benchmarks:
- Indian Large-Cap Equities: ~11.5%–13.0%
- Diversified Debt & Fixed Income: ~6.5%–7.5%
- Gold & Precious Metals: ~7.5%–8.5%
- Commercial REIT Yields: ~8.5%–9.5%

**Portfolio Expected CAGR Formulation:**
$$\text{Expected Portfolio Return} = \frac{(\text{Equity \%} \times 12.0) + (\text{Debt \%} \times 7.0) + (\text{Gold \%} \times 8.0) + (\text{REIT \%} \times 9.0)}{100}$$

> **Correction Implemented:** The system strictly uses this weighted portfolio CAGR (typically **10.2%–11.8%**) for all wealth projections. The solver search range was capped at 25% to prevent impossible 50% CAGR mathematical artifacts.

---

## 4. Single Source of Truth & Allocation Integrity

### Surplus Unification (`gcm`)
The application enforces a single variable (`gcm`) across the entire backend pipeline and frontend dashboard:

$$\text{Header Surplus} \equiv \text{Client Profile Capacity} \equiv \text{Milestone SIP Sum} \equiv \sum \text{Instrument Contributions} = \text{gcm}$$

### Exact Instrument Sum Reconciliation
In `backend/pipeline.py` (`instrument_recommendation_node`), instrument amounts are computed and reconciled with rounding corrections:
```python
eq_amt = round(gcm * eq_pct / 100.0, 2)
debt_amt = round(gcm * debt_pct / 100.0, 2)
gold_amt = round(gcm * gold_pct / 100.0, 2)
reit_amt = round(gcm * reit_pct / 100.0, 2)

diff = round(gcm - (eq_amt + debt_amt + gold_amt + reit_amt), 2)
if diff != 0:
    eq_amt = round(eq_amt + diff, 2)
```

### Safe UI State Display
When instruments are unassigned or prior to allocation finalization, the UI displays `"Not yet allocated"` rather than ambiguous `"₹0/mo"` labels.

---

## 5. Unified Financial Projection Engine

### Canonical Compounding Math
Every view (Compounding Chart, Annual Roadmap Table, Milestone Progress Cards) consumes the exact same canonical array generated by a month-by-month compounding loop:

For year $t \in [0, N]$:
$$r_m = (1 + \text{returnRate})^{1/12} - 1$$
For each month $m \in [1, 12]$:
$$\text{Portfolio}_{m} = (\text{Portfolio}_{m-1} + \text{Deposit}_{\text{monthly}}) \times (1 + r_m)$$
$$\text{Invested}_{m} = \text{Invested}_{m-1} + \text{Deposit}_{\text{monthly}}$$

### Year-on-Year Institutional Roadmap Ledger
The roadmap table provides a granular annual audit:
- **Year & Age:** Calendar year and client chronological age.
- **Working Status:** Active Salary vs. Retired Decumulation.
- **Monthly SIP & Annual Deposit:** Out-of-pocket savings committed.
- **Cumulative Invested Cash:** $\sum_{i=1}^t \text{Annual Deposit}_i$.
- **Projected Portfolio Value:** Compound value including interest gains.
- **Milestone Events:** Outflows executed and lumpsum capital additions.
- **AI Annual Action Items:** Concrete instructions (e.g. portfolio rebalancing, SWP setup, NPS lump sum execution).

### Milestone Outflows & Capital Deductions
In milestone maturity years, the required outflow is deducted directly from that year's portfolio value:
$$\text{Portfolio}_{\text{post-milestone}} = \max(0, \text{Portfolio}_{\text{pre-milestone}} - \text{Milestone Outflow})$$
If $\text{Milestone Outflow} > \text{Portfolio}$, a validation warning is logged and highlighted.

---

## 6. Backend Engineering & API Architecture

### FastAPI & SSE Streaming
The primary endpoint `/api/analyze` executes the LangGraph workflow asynchronously and streams real-time progress events using Server-Sent Events (`text/event-stream`):
```json
data: {"type": "progress", "node": "risk_profiling"}
data: {"type": "progress", "node": "affordability"}
...
data: {"type": "complete", "report": { ... }}
```

### Authentication, Security & Persistence
- **Password Security:** PBKDF2-HMAC-SHA256 with random salt and 100,000 iterations.
- **Session Tokens:** Stateless JWT with HS256 encryption.
- **Database:** Asynchronous SQLite via `aiosqlite` and `SQLAlchemy 2.0`.
- **Endpoints:**
  - `POST /api/auth/register`: Creates new user records.
  - `POST /api/auth/login`: Authenticates credentials and returns JWT bearer token.
  - `GET /api/auth/me`: Fetches profile and latest saved financial report.
  - `POST /api/auth/report`: Persists latest plan to user profile.

### Live Market Data & Diagnostic Feeds
`GET /api/market-rates`:
- Fetches live Nifty 50 and benchmark metrics from Yahoo Finance / IndianAPI.
- Features embedded fallback caches for offline resilience.

### Automated Testing & Regression Suite
Located at `backend/test_integration_surplus_and_roadmap.py`:
1. `test_roadmap_ledger_cumulative_cash_and_compounding`: Asserts cumulative cash deposited strictly increases and portfolio compounds monotonically.
2. `test_milestone_payout_deduction_from_portfolio`: Asserts milestone goal payouts deduct properly.
3. `test_instrument_recommendation_sum_matches_monthly_surplus`: Asserts exact equality between monthly surplus and the sum of recommended instruments.

---

## 7. Frontend Architecture & UI/UX Design System

### Design Aesthetics (Charcoal Obsidian & Emerald)
- **Color Palette:**
  - Background: Deep Charcoal Obsidian (`#09090b` / `#0d1117`)
  - Surfaces: Slate Obsidian (`#18181b` / `#1f2937`)
  - Primary Accents: Emerald Green (`#10b981` / `#059669`)
  - Secondary Accents: Cyan (`#06b6d4`), Amber (`#f59e0b`), Lavender (`#a78bfa`)
- **Global Theme Persistence:** Context-backed Dark/Light switch synchronized via `localStorage`.

### Intake Questionnaire Architecture (`Questionnaire.jsx`)
- 8-step intuitive intake flow:
  1. Section A: 8-Question Risk Tolerance Questionnaire.
  2. Section B: Personal Details, Income Stability, Living Expenses & Loans.
  3. Section C: Retirement Holdings (EPF, PPF, NPS, VPF, Superannuation).
  4. Section D: Goal Specification (Timeline, Current Savings, Loan Financing).
  5. Section E: Inflation & Economic Assumptions.
  6. Section F: Insurance Coverage (Life Sum Assured, Health Floater).
  7. Section G: Future Lumpsum Inflows (Bonuses, Maturities, Asset Sales).
  8. Section H: Review & AI Pipeline Dispatch.
- Dynamic Indian Rupee formatter displaying readable amounts (e.g. ₹1.25 Crore).

### Command Center Dashboard (`ReportDashboard.jsx`)
- **Header Bar:** Profile badge, feasibility indicator, theme toggle, and PDF print export.
- **Hero KPI Banner:** Inflation-pegged corpus, single-source monthly SIP, asset-weighted Portfolio CAGR.
- **Goal Milestones Grid:** Progress meters, feasibility probability, and specific PFRDA/tax guidance.
- **Interactive Compounding Trajectory Area Chart:** Recharts Area Chart displaying Total Portfolio Wealth vs. Money Invested vs. Goal Target.
- **Year-on-Year Institutional Roadmap Table:** Granular year-by-year financial ledger.
- **Corpus Allocation & Instruments View:** Donut asset mix chart and category-level mutual fund, bond, gold, and REIT cards.
- **Executive Advisory Markdown Report:** Full narrative report synthesized by the Explanation Agent.

---

## 8. Complete File-by-File Codebase Inventory

```
Goalwiser/
├── .env                                       # Environment configuration
├── .env.example                               # Environment template
├── README.md                                  # Public project documentation
├── all.md                                     # Comprehensive engineering & system report
├── requirements.txt                           # Python dependencies
├── backend/
│   ├── main.py                                # FastAPI app, CORS, routes & SSE stream
│   ├── pipeline.py                            # LangGraph 8-agent workflow compilation
│   ├── database.py                            # SQLite async SQLAlchemy engine & models
│   ├── auth.py                                # JWT auth, password hashing & persistence
│   ├── llm_config.py                          # Local Ollama Qwen3.5 LLM configuration
│   ├── create_admin.py                        # Admin user setup & report seeder
│   ├── smoke_test.py                          # Health test script for agents & packages
│   ├── test_integration_surplus_and_roadmap.py # Automated integration/regression test suite
│   ├── summary.md                             # Architectural design & rationale document
│   ├── agents/
│   │   ├── risk_profiling_agent.py            # Agent 1: Risk profiling & inconsistency check
│   │   ├── affordability_agent.py             # Agent 2: Cashflow, debt & emergency buffer
│   │   ├── retirement_aggregation_agent.py    # Agent 3: EPF/PPF/NPS aggregation
│   │   ├── insurance_adequacy_agent.py        # Agent 4: Life & health coverage checks
│   │   ├── goal_planning_agent.py             # Agent 5: 6% CPI inflation & feasibility
│   │   ├── asset_allocation_agent.py          # Agent 6: Asset class percentages & glide path
│   │   ├── instrument_recommendation_agent.py # Agent 7: Direct instrument allocation
│   │   └── explanation_agent.py               # Agent 8: Advisory report synthesis
│   └── tools/
│       ├── __init__.py                        # Tool package exports
│       ├── agent_tools.py                     # Deterministic financial math library
│       ├── lookup_instruments.py              # IndianAPI & category lookup tools
│       ├── fd_rates.py                        # SQLite FD rate table & upsert logic
│       ├── static_data.py                     # Government small savings rates & tables
│       └── cache.py                           # JSON caching layer for API stability
└── frontend/
    └── my-app/
        ├── index.html                         # Entry HTML
        ├── package.json                       # Node dependencies
        ├── vite.config.js                     # Vite build configuration
        └── src/
            ├── App.jsx                        # Main router configuration
            ├── main.jsx                       # React entry point
            ├── index.css                      # Semantic CSS variables & dark theming
            ├── context/
            │   └── AuthContext.jsx            # User authentication state provider
            ├── pages/
            │   ├── LandingPage.jsx            # Marketing landing page & hero demo
            │   ├── Questionnaire.jsx          # 8-step intake flow with real-time SSE
            │   └── ReportDashboard.jsx        # Command center report dashboard
            └── components/
                ├── MarketTicker.jsx           # Live scrolling market marquee
                ├── ThemeToggle.jsx            # Dark/Light mode switcher
                ├── AuthModal.jsx              # Modal for user login and signup
                └── ui/                        # Reusable UI component library
```

---

## 9. Ethical, Legal & SEBI Regulatory Boundaries

Investment advisory is a regulated activity in India under SEBI (Investment Advisers) Regulations, 2013. GoalWiser is engineered strictly as an **educational decision-support and financial literacy tool**:

1. **Category-Level Guidance:** Recommendations focus on regulatory asset classes and AMFI mutual fund categories rather than soliciting individual commercial schemes.
2. **Equity Guardrails:** Stock allocations for Conservative and Moderate profiles are capped and restricted to long-term goals ($>7\text{–}10\text{ years}$).
3. **Mandatory Disclaimer:** Every synthesized report includes an explicit regulatory notice advising consultation with a SEBI-registered advisor before making investment commitments.
4. **Zero Autonomous Action:** The system never executes trades or moves funds; human review and consent are mandatory.

---

## 10. Recent Fixes, Enhancements & Verification Log

| Area | Issue Identified | Resolution Implemented | Verification |
|---|---|---|---|
| **Return Rate Modeling** | Binary solver returned ungrounded 50% CAGR ceiling for ambitious goals, causing chart to project ₹708 Cr. | Capped solver search bounds ($0\% - 25\%$) and anchored all compounding models strictly to realistic asset-weighted Portfolio CAGR (10.2%–12%). | Projections now reflect realistic ₹5.5–6.0 Cr wealth for ₹59k/mo SIP over 20 years. |
| **Surplus Alignment** | Dashboard Header, Advisory Text, and Instrument cards displayed conflicting amounts (₹59,024 vs ₹0 vs ₹0). | Sourced `gcm` from a single source of truth (`goal_contribution_monthly`) across `pipeline.py` and `ReportDashboard.jsx`. Reconciled instrument allocations down to the single rupee. | Verified through `test_instrument_recommendation_sum_matches_monthly_surplus`. |
| **Roadmap Accumulation** | Year-on-Year Roadmap table showed ₹0 for Cumulative Cash and Portfolio values. | Unified the projection engine; fixed `build_yearly_cashflow_schedule` in `agent_tools.py` and `ReportDashboard.jsx` to ensure strict month-by-month compounding and year-over-year accumulation. | Verified through `test_roadmap_ledger_cumulative_cash_and_compounding`. |
| **UI Aesthetics & Theming** | Bright/harsh dark theme without global synchronization on landing page. | Implemented Charcoal Obsidian (`#09090b`) and Emerald theme across all landing and dashboard surfaces with `ThemeToggle` persistence. | Verified in both Dark and Light modes. |
| **Automated Testing** | Need for regression tests asserting data integrity. | Created `backend/test_integration_surplus_and_roadmap.py` covering surplus equality, accumulation monotonicity, and milestone payouts. | 100% test pass rate (`pytest`). |

---

*GoalWiser (Lakshya) — Agentic AI Multi-Agent Financial Planning System*

# GoalWiser (Lakshya) 🎯

> **A multi-agent AI system for goal-based financial planning in the Indian market.**

GoalWiser helps individuals build grounded, explainable investment plans for specific financial goals — buying a house, funding a child's education, building a retirement corpus — by reasoning across their real affordability, existing savings, psychological risk tolerance, insurance coverage, and India-specific tax and inflation dynamics.

---

## Table of Contents

- [Why GoalWiser?](#why-goalwiser)
- [System Architecture](#system-architecture)
- [Agent Pipeline](#agent-pipeline)
- [Unified Financial Projection Engine](#unified-financial-projection-engine)
- [Single Source of Truth & Allocation Integrity](#single-source-of-truth--allocation-integrity)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Setup](#environment-setup)
  - [Database Setup](#database-setup)
  - [Running Backend & Frontend](#running-backend--frontend)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Data Sources](#data-sources)
  - [FD Rates — Seeding the Database](#fd-rates--seeding-the-database)
- [API Reference](#api-reference)
- [Scope Boundaries](#scope-boundaries)
- [Ethical & Regulatory Note](#ethical--regulatory-note)

---

## Why GoalWiser?

Most financial planning tools fall into two categories:

- **Static calculators** — take a goal amount and timeline, return one SIP figure, ignoring affordability, inflation, existing savings, or insurance.
- **Generic robo-advisors** — optimize a portfolio in the abstract, without accounting for country-specific instruments, tax rules, or a specific, feasibility-checked goal.

GoalWiser closes this gap by mirroring the reasoning of a professional financial planner through eight specialized AI agents, each responsible for one dimension of financial reasoning, working together in a coordinated pipeline.

---

## System Architecture

```
User Questionnaire (risk, income, retirement, goals, insurance, inflows)
        │
┌───────┴─────── Parallel Tier (no inter-dependencies) ───────────────┐
│  Risk Profiling  │  Affordability  │  Retirement Aggregation  │  Insurance  │
└───────┬─────────────────────────────────────────────────────────────┘
        │
Goal Planning Agent  (feasibility · 6% CPI inflation · lumpsum inflows · loan financing)
        │ infeasible?  ──yes──►  Goal Negotiator (LLM explores delay / reduce / save-more via a solver tool;
        │                        code enforces limits; deterministic fallback)
Asset Allocation Agent  (debt / equity / gold / REIT split + glide path)
        │
Instrument Recommendation Agent  (FD · mutual fund · gold · REIT picks + exact sum reconciliation)
        │
Explanation Agent  (plain-English synthesis, no new claims introduced)
        │
Human Review  ← system empowers users as a decision-support copilot
```

---

## Agent Pipeline

| # | Agent | Responsibility |
|---|---|---|
| 1 | **Risk Profiling Agent** | Interprets 8 situational questions into Conservative / Moderate / Aggressive, checks for internal inconsistency |
| 2 | **Affordability Agent** | Calculates real monthly investable surplus from income, expenses, and loan obligations; prioritizes emergency-fund adequacy |
| 3 | **Retirement Asset Aggregation Agent** | Aggregates EPF, PPF, NPS into existing corpus/contributions; applies a three-way NPS treatment rule (`grow_untouched` / `avoid_unless_shortfall` / `not_applicable`) based on real PFRDA withdrawal regulations |
| 4 | **Insurance Adequacy Agent** | Checks life and health coverage against adequacy thresholds; flags protection gaps before investment planning proceeds |
| 5 | **Goal Planning Agent** | Applies inflation adjustment, subtracts existing savings/lumpsum inflows/loan-financed portions, determines goal feasibility |
| 6 | **Asset Allocation Agent** | Determines debt/equity/gold/REIT allocation using age-based heuristic, risk-profile adjustment, and timeline glide path |
| 7 | **Instrument Recommendation Agent** | Maps allocation percentages to real financial instruments with exact sum reconciliation matching investable surplus |
| 8 | **Explanation Agent** | Synthesizes all upstream outputs into one coherent plain-English report; introduces zero ungrounded claims |

> Agents 1–4 run **concurrently** (no interdependencies).
> Agents 5–8 form a **sequential chain**, each depending on the outputs of those before it.

---

## Unified Financial Projection Engine

GoalWiser utilizes a **single canonical multi-year projection engine** shared synchronously across all visualization and reporting layers:

1. **Interactive Compounding Trajectory Chart**:
   - Models month-by-month compounding anchored strictly in realistic, asset-weighted portfolio expected returns (typically **10.2%–12.0% CAGR** for Indian diversified equity/debt/gold/REIT allocations).
   - Prevents ungrounded exponential distortions by decoupling theoretical required returns from actual portfolio compounding models.
2. **Year-on-Year Institutional Roadmap Ledger**:
   - Computes an annual ledger where $\text{cumulativeInvested}[\text{year}] = \text{cumulativeInvested}[\text{year}-1] + \text{annualDeposit}[\text{year}]$.
   - Tracks portfolio expansion, milestone goal outflows, lumpsum inflows, and life transitions (Active Salary $\rightarrow$ Retirement Decumulation).
3. **Milestone Goal Outflows**:
   - In maturity milestone years (e.g. Child's Education or Home Purchase), target outflows are deducted directly from the projected portfolio balance, with automated validation assertions logging any capital shortfalls.

---

## Single Source of Truth & Allocation Integrity

To eliminate data discrepancies across UI surfaces:

- **Monthly Investable Capacity (`gcm`)** is derived exclusively from the Affordability calculation (`goal_contribution_monthly`), which serves as the single source of truth for the Dashboard Header, Advisory Text Report, Milestone SIP sums, and Instrument tables.
- **Instrument Sum Reconciliation**:
  $$\sum \text{Instrument Monthly Contribution} = \text{Total Monthly Cash Surplus (gcm)}$$
  Every rupee of monthly surplus is allocated across equity, debt, gold, and REIT instruments with penny-rounding reconciliation.
- **Safe UI Fallbacks**: When instruments have not yet been assigned specific allocations, the UI displays `"Not yet allocated"` instead of ambiguous `"₹0/mo"` labels.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Agent orchestration | LangGraph (state machine with concurrent nodes + conditional edges) |
| Language model | Qwen3.5 4B via Ollama — fully offline, zero external LLM API dependency |
| Backend API | FastAPI + Uvicorn with Server-Sent Events (SSE) streaming |
| Database | SQLite via async SQLAlchemy & aiosqlite (user profiles, plans, FD rates in `backend/goalwiser.db`) |
| Frontend | React (Vite, Tailwind CSS, Shadcn Recharts, Lucide / Material Symbols) |
| Theming | Obsidian Charcoal dark mode & clean light mode with global persistence |
| Instrument data | IndianAPI (NSE/BSE index constituents, mutual fund categories, gold price) |

---

## Project Structure

```
Goalwiser/
├── .env                        # Local secrets — never commit this
├── .env.example                # Template — copy to .env and fill in values
├── requirements.txt
├── README.md
├── frontend/                   # React Vite application
│   └── my-app/
│       ├── src/
│       │   ├── pages/
│       │   │   ├── LandingPage.jsx      # Marketing hero, theme toggle, feature pillars
│       │   │   ├── Questionnaire.jsx    # 8-step intake flow with real-time SSE progress
│       │   │   └── ReportDashboard.jsx  # Interactive blueprint, charts, ledger & mix
│       │   ├── components/
│       │   │   ├── MarketTicker.jsx     # Real-time marquee index/gold ticker
│       │   │   ├── ThemeToggle.jsx      # Dark/Light theme switch
│       │   │   └── PortfolioSentinel.jsx # Portfolio view
│       │   └── index.css                # Semantic CSS tokens (Obsidian/Emerald)
└── backend/
    ├── main.py                 # FastAPI application entry point
    ├── pipeline.py             # LangGraph 8-agent compilation & execution
    ├── database.py             # SQLite async database models & connection
    ├── auth.py                 # JWT authentication & report persistence
    ├── goalwiser.db            # Created on first run, never committed
    ├── llm_config.py           # Ollama model configuration
    ├── smoke_test.py           # End-to-end smoke test against all agents
    ├── test_personas.py        # Pipeline tests on nine personas
    ├── test_negotiator.py      # Goal Negotiator tests
    ├── summary.md              # Full project description & design rationale
    ├── agents/
    │   ├── risk_profiling_agent.py
    │   ├── affordability_agent.py
    │   ├── retirement_aggregation_agent.py
    │   ├── insurance_adequacy_agent.py
    │   ├── goal_planning_agent.py
    │   ├── asset_allocation_agent.py
    │   ├── instrument_recommendation_agent.py
    │   └── explanation_agent.py
    └── tools/
        ├── __init__.py            # Public tool API
        ├── agent_tools.py         # Deterministic mathematical calculation functions
        ├── lookup_instruments.py  # IndianAPI data fetchers + instrument categories
        ├── fd_rates.py            # SQLite-backed FD rate store (upsert + query)
        ├── static_data.py         # PPF, EPF, SGB static government tables
        └── cache.py               # Local JSON cache (demo-day protection)
```

---

## Getting Started

### Prerequisites

| Requirement | Notes |
|---|---|
| Python 3.11+ | Tested on Python 3.12 |
| Node.js 18+ | For React frontend |
| [Ollama](https://ollama.com) | Local LLM runtime |
| IndianAPI key | Free tier at [indianapi.in](https://indianapi.in/dashboard) |

### Installation

```powershell
# Enter the project directory
cd Goalwiser

# Create and activate Python virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install Python backend dependencies
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Install frontend dependencies
cd frontend/my-app
npm install
cd ../..
```

### Environment Setup

```powershell
Copy-Item .env.example .env
```

Open `.env` and fill in your values:

```env
# IndianAPI — free key at https://indianapi.in/dashboard
INDIAN_API_KEY=your_key_here
INDIAN_API_BASE=https://api.indianapi.in

# Ollama — start with: ollama serve
# Pull the model with: ollama pull qwen3.5:4b
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3.5:4b
OLLAMA_TEMPERATURE=0.0
OLLAMA_NUM_CTX=8192

# Required: python -c "import secrets; print(secrets.token_hex(32))"
JWT_SECRET_KEY=your_random_key_here

# SQLite Database (automatically initialized in backend/goalwiser.db)
DATABASE_URL=sqlite+aiosqlite:///backend/goalwiser.db

# FastAPI
APP_ENV=development
APP_PORT=8000
APP_RELOAD=true

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:5173,http://localhost:5174
```

### Database Setup

SQLite is automatically initialized on backend startup in `backend/goalwiser.db`.

```powershell
# Optional: create a demo account with a sample report (set ADMIN_EMAIL and ADMIN_PASSWORD in .env first)
python backend/create_admin.py
```

### Running Backend & Frontend

```powershell
# Terminal 1: Start Ollama (if not already running)
ollama serve

# Terminal 2: Start FastAPI Backend
python -m uvicorn backend.main:app --reload --port 8000

# Terminal 3: Start React Frontend
cd frontend/my-app
npm run dev
```

| Application | URL |
|---|---|
| Frontend Web App | http://localhost:5173 or http://localhost:5174 |
| Backend API | http://localhost:8000/ |
| Health Check | http://localhost:8000/health |
| Swagger API Docs | http://localhost:8000/docs |

---

## Testing & Quality Assurance

Run the full suite (no Ollama needed - the LLM is stubbed, so results are deterministic):

```powershell
python -m pytest backend/test_personas.py backend/test_negotiator.py backend/test_portfolio_auth.py
```

**`test_personas.py`** runs the real LangGraph pipeline on nine hand-reasoned personas (comfortable saver,
stretch goal, hopeless goal, conservative short horizon, young aggressive, overspender, retired client,
missing insurance, inconsistent risk answers) plus graph-shape checks (parallel tier, conditional negotiator edge).

**`test_negotiator.py`** tests the Goal Negotiator with a scripted fake LLM: tool feedback reaches the model,
out-of-bounds proposals are rejected, an unverified plan can never be recommended, and the deterministic
search takes over when the LLM fails.

---

## Data Sources

| Data need | Source |
|---|---|
| Equity index constituents | IndianAPI — Nifty 50, Nifty 100, Nifty 500 |
| Mutual fund categories | IndianAPI — AMFI-standard categories (category-level only) |
| Live gold price | IndianAPI — 24K per 10g, INR; cached 1 hour |
| **FD rates** | **SQLite `fd_rates` table** — one row per `(bank_name, tenure_months)`, upserted weekly |
| PPF rate | RBI Small Savings Scheme notification — updated quarterly in `static_data.py` |
| EPF rate | EPFO circular — updated annually in `static_data.py` |
| SGB details | RBI SGB issue schedule — updated per tranche in `static_data.py` |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Root — service information |
| `GET` | `/health` | Dependency health check (Ollama, DB, IndianAPI) |
| `POST` | `/api/analyze` | Full 8-agent LangGraph execution via Server-Sent Events (SSE) |
| `GET` | `/api/market-rates` | Live Indian indices, Gold, and benchmark equities |
| `POST` | `/api/auth/register` | User registration |
| `POST` | `/api/auth/login` | JWT login authentication |
| `GET` | `/api/auth/me` | Current authenticated user profile |
| `POST` | `/api/auth/report` | Persist generated report to user profile |
| `GET` | `/api/auth/report` | Fetch latest saved user report |
| `GET` | `/docs` | Interactive Swagger UI docs |

---

## Scope Boundaries

**In scope:**
- Single-goal & multi-milestone planning with full feasibility, allocation, and instrument recommendations
- Insurance adequacy gating before investment planning proceeds
- Loan-financed goal portions and known lumpsum future inflows
- India-specific tax and instrument reasoning (EPF, PPF, NPS, SGB, Sec 80C/80CCD)
- Categorical fund and instrument picks with timeline-based guardrails

**Out of scope (future work):**
- Direct brokerage/bank execution and trade routing
- Full insurance policy underwriting (adequacy check only)
- Automatic continuous live portfolio rebalancing

---

## Ethical & Regulatory Note

Investment advice is a regulated activity in India (SEBI). GoalWiser is scoped as an **educational and decision-support tool only**, not a licensed advisory product:

- Mutual fund recommendations remain at **category level** — no specific fund soliciting
- Stock recommendations for Conservative/Moderate profiles are **capped** as a fraction of equity allocation
- Every generated report includes an explicit **disclaimer** recommending consultation with a SEBI-registered advisor
- **No recommendation is ever acted upon autonomously** — human review is always the final step

---

*GoalWiser (Lakshya) — Multi-Agent Financial Planning System*

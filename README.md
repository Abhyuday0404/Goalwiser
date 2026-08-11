# GoalWiser (Lakshya) 🎯

> **A multi-agent AI system for goal-based financial planning in the Indian market.**

GoalWiser helps individuals build grounded, explainable investment plans for specific financial goals — buying a house, funding a child's education, building a retirement corpus — by reasoning across their real affordability, existing savings, psychological risk tolerance, insurance coverage, and India-specific tax and inflation dynamics.

---

## Table of Contents

- [Why GoalWiser?](#why-goalwiser)
- [System Architecture](#system-architecture)
- [Agent Pipeline](#agent-pipeline)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Setup](#environment-setup)
  - [Database Setup](#database-setup)
  - [Running the Backend](#running-the-backend)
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
        |
+---------------- Parallel Tier (no inter-dependencies) ----------------+
|  Risk Profiling  |  Affordability  |  Retirement Aggregation  |  Insurance  |
+-----------------------------------------------------------------------+
        |
Goal Planning Agent  (feasibility · inflation · lumpsum inflows · loan financing)
        |
Asset Allocation Agent  (debt / equity / gold / REIT split + glide path)
        |
Instrument Recommendation Agent  (FD · mutual fund · gold · REIT picks)
        |
Explanation Agent  (plain-English report, no new claims introduced)
        |
Human Review  <- system never acts autonomously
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
| 7 | **Instrument Recommendation Agent** | Maps allocation percentages to real, category-appropriate financial instruments with India-specific tax-efficiency reasoning |
| 8 | **Explanation Agent** | Synthesizes all upstream outputs into one coherent plain-English report; introduces no new claims |

> Agents 1-4 run **concurrently** (no interdependencies).
> Agents 5-8 form a **sequential chain**, each depending on the outputs of those before it.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Agent orchestration | LangGraph (state machine with concurrent nodes + conditional edges) |
| Language model | Qwen3.5 4B via Ollama — fully offline, no external LLM API |
| Backend API | FastAPI + Uvicorn |
| Database | PostgreSQL (user profiles, goals, plans, FD rates) |
| DB migrations | Alembic |
| Frontend | React (multi-step questionnaire + report dashboard) |
| Instrument data | IndianAPI (NSE/BSE index constituents, mutual fund categories, gold price) |

---

## Project Structure

```
Goalwiser/
├── .env                        # Local secrets — never commit this
├── .env.example                # Template — copy to .env and fill in values
├── requirements.txt
├── plan.md                     # Project build plan (14-week phased)
├── README.md
└── backend/
    ├── main.py                 # FastAPI application entry point
    ├── llm_config.py           # Ollama model configuration
    ├── smoke_test.py           # End-to-end smoke test against all agents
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
        ├── lookup_instruments.py  # IndianAPI data fetchers + instrument categories
        ├── fd_rates.py            # PostgreSQL-backed FD rate store (upsert + query)
        ├── static_data.py         # PPF, EPF, SGB static government tables
        └── cache.py               # Local JSON cache (demo-day protection)
```

---

## Getting Started

### Prerequisites

| Requirement | Notes |
|---|---|
| Python 3.11+ | Tested on 3.12 |
| PostgreSQL 14+ | Local or Docker |
| [Ollama](https://ollama.com) | Local LLM runtime |
| IndianAPI key | Free tier at [indianapi.in](https://indianapi.in/dashboard) |

### Installation

```powershell
# Enter the project directory
cd C:\Sem-7\AgenticAI\Goalwiser

# Create and activate a virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependencies — always use the venv's python.exe directly
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Install the sync Postgres driver used by fd_rates.py
.\.venv\Scripts\python.exe -m pip install psycopg2-binary
```

> **Note on pip:** If `pip.exe` gives a *"cannot find file"* error, use
> `.\.venv\Scripts\python.exe -m pip install ...` directly — this bypasses
> the broken launcher and always resolves to the correct venv interpreter.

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

# PostgreSQL
DATABASE_URL=postgresql+asyncpg://goalwiser:password@localhost:5432/goalwiser_db

# FastAPI
APP_ENV=development
APP_PORT=8000
APP_RELOAD=true

# CORS (React dev server)
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

### Database Setup

**1. Create the PostgreSQL database and user:**

```sql
CREATE USER goalwiser WITH PASSWORD 'password';
CREATE DATABASE goalwiser_db OWNER goalwiser;
```

**2. Initialize the FD rates table and seed it with current rates:**

```python
# Run once from the Goalwiser/ directory with the venv active
from backend.tools.fd_rates import ensure_table, upsert_fd_rates

ensure_table()  # creates fd_rates table if it doesn't exist

upsert_fd_rates("SBI",                  {12: (6.25, 6.75), 36: (6.30, 6.80), 60: (6.05, 7.05)})
upsert_fd_rates("HDFC Bank",            {12: (6.25, 6.75), 36: (6.45, 6.95), 60: (6.40, 6.90)})
upsert_fd_rates("ICICI Bank",           {12: (6.25, 6.75), 36: (6.45, 6.95), 60: (6.50, 7.10)})
upsert_fd_rates("Punjab National Bank", {12: (6.25, 6.75), 36: (6.30, 6.80), 60: (6.10, 6.60)})
upsert_fd_rates("Axis Bank",            {12: (6.25, 6.75), 36: (6.60, 7.10), 60: (6.60, 7.35)})
upsert_fd_rates("Bank of Baroda",       {12: (6.25, 6.75), 36: (6.25, 6.75), 60: (6.30, 6.90)})
upsert_fd_rates("Canara Bank",          {12: (6.25, 6.75), 36: (6.25, 6.75), 60: (6.25, 6.75)})
upsert_fd_rates("Kotak Mahindra Bank",  {12: (6.35, 6.85), 36: (6.40, 6.90), 60: (6.25, 6.75)})
upsert_fd_rates("Union Bank of India",  {12: (6.20, 6.70), 36: (6.10, 6.60), 60: (6.00, 6.50)})
upsert_fd_rates("IndusInd Bank",        {12: (6.75, 7.25), 36: (7.00, 7.50), 60: (6.65, 7.15)})
upsert_fd_rates("IDFC First Bank",      {12: (6.50, 7.00), 36: (7.35, 7.85), 60: (6.75, 7.25)})
upsert_fd_rates("Yes Bank",             {12: (6.65, 7.15), 36: (7.00, 7.75), 60: (6.75, 7.50)})
upsert_fd_rates("Bank of Maharashtra",  {12: (6.20, 6.70), 36: (5.25, 5.75), 60: (5.00, 5.50)})
upsert_fd_rates("Indian Bank",          {12: (6.10, 6.60), 36: (6.05, 6.55), 60: (6.00, 6.50)})
upsert_fd_rates("IDBI Bank",            {12: (6.20, 6.70), 36: (6.35, 6.85), 60: (6.25, 6.75)})
```

> The system **gracefully falls back** to embedded static rates when the database
> is unreachable — demo-day safe by design.

### Running the Backend

```powershell
# Ensure Ollama is running
ollama serve

# Start the FastAPI server (from Goalwiser/ with venv active)
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

| URL | Description |
|---|---|
| http://localhost:8000/ | Root — lists available endpoints |
| http://localhost:8000/health | Dependency health check |
| http://localhost:8000/docs | Swagger UI |

---

## Data Sources

| Data need | Source |
|---|---|
| Equity index constituents | IndianAPI — Nifty 50, Nifty 100, Nifty 500 |
| Mutual fund categories | IndianAPI — AMFI-standard categories (category-level only) |
| Live gold price | IndianAPI — 24K per 10g, INR; cached 1 hour |
| **FD rates** | **PostgreSQL `fd_rates` table** — one row per `(bank_name, tenure_months)`, upserted weekly |
| PPF rate | RBI Small Savings Scheme notification — updated quarterly in `static_data.py` |
| EPF rate | EPFO circular — updated annually in `static_data.py` |
| SGB details | RBI SGB issue schedule — updated per tranche in `static_data.py` |

### FD Rates — Seeding the Database

The `fd_rates` table uses a **flat upsert design** — one row per `(bank_name, tenure_months)`, overwritten on each refresh. This is the correct design because the Instrument Recommendation Agent only needs today's best rate; it does not reason about rate trends.

**Schema:**

```sql
CREATE TABLE IF NOT EXISTS fd_rates (
    bank_name       VARCHAR(80)    NOT NULL,
    tenure_months   INT            NOT NULL,
    interest_rate   DECIMAL(5,2)   NOT NULL,
    senior_rate     DECIMAL(5,2),
    last_updated    DATE           NOT NULL DEFAULT CURRENT_DATE,
    source          VARCHAR(20)    NOT NULL DEFAULT 'manual',
    PRIMARY KEY (bank_name, tenure_months)
);
```

**Current rates (Aug 2026):**

| Bank | 1yr Gen | 1yr Sr | 3yr Gen | 3yr Sr | 5yr Gen | 5yr Sr |
|---|---|---|---|---|---|---|
| SBI | 6.25% | 6.75% | 6.30% | 6.80% | 6.05% | 7.05% |
| HDFC Bank | 6.25% | 6.75% | 6.45% | 6.95% | 6.40% | 6.90% |
| ICICI Bank | 6.25% | 6.75% | 6.45% | 6.95% | 6.50% | 7.10% |
| Punjab National Bank | 6.25% | 6.75% | 6.30% | 6.80% | 6.10% | 6.60% |
| Axis Bank | 6.25% | 6.75% | 6.60% | 7.10% | 6.60% | 7.35% |
| Bank of Baroda | 6.25% | 6.75% | 6.25% | 6.75% | 6.30% | 6.90% |
| Canara Bank | 6.25% | 6.75% | 6.25% | 6.75% | 6.25% | 6.75% |
| Kotak Mahindra Bank | 6.35% | 6.85% | 6.40% | 6.90% | 6.25% | 6.75% |
| Union Bank of India | 6.20% | 6.70% | 6.10% | 6.60% | 6.00% | 6.50% |
| IndusInd Bank | 6.75% | 7.25% | 7.00% | 7.50% | 6.65% | 7.15% |
| IDFC First Bank | 6.50% | 7.00% | 7.35% | 7.85% | 6.75% | 7.25% |
| Yes Bank | 6.65% | 7.15% | 7.00% | 7.75% | 6.75% | 7.50% |
| Bank of Maharashtra | 6.20% | 6.70% | 5.25% | 5.75% | 5.00% | 5.50% |
| Indian Bank | 6.10% | 6.60% | 6.05% | 6.55% | 6.00% | 6.50% |
| IDBI Bank | 6.20% | 6.70% | 6.35% | 6.85% | 6.25% | 6.75% |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Root — lists available endpoints |
| `GET` | `/health` | Checks IndianAPI key, Ollama reachability, env |
| `GET` | `/api/chat` | Returns in-memory chat history |
| `POST` | `/api/chat` | Send a user message, get a bot reply |
| `GET` | `/docs` | Swagger UI (auto-generated) |

---

## Scope Boundaries

**In scope:**
- Single-goal planning with full feasibility, allocation, and instrument recommendation
- Insurance adequacy gating before investment planning proceeds
- Loan-financed goal portions and known lumpsum future inflows
- India-specific tax and instrument reasoning (EPF, PPF, NPS, SGB, Sec 80C/80CCD)
- Individual stock recommendations for all risk profiles with timeline-based guardrails

**Out of scope (future work):**
- Brokerage/bank integration and trade execution
- Full insurance policy recommendation (adequacy check only)
- Live streaming market data
- Multi-goal prioritization across simultaneous goals
- Automatic periodic re-planning

---

## Ethical & Regulatory Note

Investment advice is a regulated activity in India (SEBI). GoalWiser is scoped as an **educational and decision-support tool only**, not a licensed advisory product:

- Mutual fund recommendations remain at **category level** — no specific fund names
- Stock recommendations for Conservative/Moderate profiles are **capped** as a fraction of equity allocation
- Every generated report includes a **disclaimer** recommending consultation with a qualified financial advisor
- **No recommendation is ever acted upon autonomously** — human review is always the final step

---

*GoalWiser (Lakshya) — Sem 7 Agentic AI Project*

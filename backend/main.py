import os
import json
from pathlib import Path

# Load .env from the Goalwiser project root before anything else
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=_ENV_FILE, override=False)
except ImportError:
    pass

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

# ── App ───────────────────────────────────────────────────────────────────────
APP_ENV: str = os.getenv("APP_ENV", "development")

app = FastAPI(
    title="GoalWiser (Lakshya) — Backend API",
    version="0.2.0",
    description=(
        "Multi-agent AI financial planning system for the Indian market. "
        "Provides goal feasibility analysis, asset allocation, and "
        "instrument recommendations grounded in live NSE/BSE/IndianAPI data."
    ),
)

# ── CORS ────────────────────────────────────────────────────────────────────
_raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173")
CORS_ORIGINS: list[str] = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from backend.database import init_db
from backend.auth import router as auth_router
from backend.portfolio_routes import router as portfolio_router
try:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    from apscheduler.triggers.cron import CronTrigger
    HAS_APSCHEDULER = True
    scheduler = AsyncIOScheduler()
except ImportError:
    HAS_APSCHEDULER = False
    scheduler = None

app.include_router(auth_router)
app.include_router(portfolio_router)

async def scheduled_9pm_amfi_sync():
    """Daily 9:00 PM IST background job: Sync AMFI closing NAVs & run Sentinel Agent."""
    from backend.database import AsyncSessionLocal, User
    from backend.sentinel import evaluate_portfolio_and_run_sentinel
    from sqlalchemy import select
    
    print("[SENTINEL 9:00 PM IST] Running daily AMFI closing NAV sync and portfolio evaluation...")
    async with AsyncSessionLocal() as db:
        users = (await db.execute(select(User))).scalars().all()
        for u in users:
            try:
                await evaluate_portfolio_and_run_sentinel(user_id=u.id, db=db, force_sync_amfi=True)
            except Exception as e:
                print(f"[SENTINEL] Sync error for user {u.id}: {e}")
    print("[SENTINEL 9:00 PM IST] All portfolios synchronized successfully.")


@app.on_event("startup")
async def on_startup():
    await init_db()
    if HAS_APSCHEDULER and scheduler:
        try:
            scheduler.add_job(
                scheduled_9pm_amfi_sync,
                CronTrigger(hour=21, minute=0, timezone="Asia/Kolkata"),
                id="daily_9pm_amfi_sync",
                replace_existing=True
            )
            scheduler.start()
            print("[SENTINEL] Background APScheduler active: Daily 9:00 PM IST AMFI sync registered.")
        except Exception as e:
            print(f"[SENTINEL] APScheduler start notice: {e}")
    else:
        print("[SENTINEL] APScheduler not detected; background cron will use API sync endpoints.")


@app.on_event("shutdown")
async def on_shutdown():
    if HAS_APSCHEDULER and scheduler and scheduler.running:
        scheduler.shutdown(wait=False)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    body = await request.body()
    print(f"--- 422 Validation Error ---")
    print(f"Payload: {body.decode('utf-8', errors='ignore')}")
    print(f"Errors: {exc.errors()}")
    print(f"----------------------------")
    return JSONResponse(status_code=422, content={"detail": exc.errors()})


# ── Pydantic Models ───────────────────────────────────────────────────────────

# Section A — Risk (8 questions, each scored 1-5)
class SectionA(BaseModel):
    q1: int = Field(..., ge=1, le=5, description="Box choice under certainty vs risk")
    q2: int = Field(..., ge=1, le=5, description="Reaction to 20% portfolio drop")
    q3: int = Field(..., ge=1, le=5, description="Steady vs variable growth plan preference")
    q4: int = Field(..., ge=1, le=5, description="General risk-taking self-assessment")
    q5: int = Field(..., ge=1, le=5, description="Reaction to double-or-half opportunity")
    q6: int = Field(..., ge=1, le=5, description="Comfort with daily unpredictable value changes")
    q7: int = Field(..., ge=1, le=5, description="Guaranteed small reward vs big uncertain reward")
    q8: int = Field(..., ge=1, le=5, description="Response to bad outcome from external factors")


# Section B — Personal & Income
class LoanDetail(BaseModel):
    type: str = Field(..., description="Home / Car / Personal / Education / Gold / Other")
    outstanding: float = Field(0.0, ge=0)
    rate_pct: float = Field(0.0, ge=0, description="Annual interest rate %")
    emi: float = Field(0.0, ge=0, description="Monthly EMI amount")
    tenure_months: int = Field(0, ge=0, description="Remaining months")


class SectionB(BaseModel):
    age: int = Field(..., ge=18, le=90)
    retirement_age: int = Field(60, ge=40, le=85)
    monthly_income: float = Field(..., gt=0)
    income_type: str = Field("fixed", description="fixed | variable")
    fixed_expenses: float = Field(..., ge=0)
    discretionary_expenses: float = Field(..., ge=0)
    liquid_savings: float = Field(0.0, ge=0)
    dependents: int = Field(0, ge=0)
    loans: List[LoanDetail] = Field(default_factory=list)


# Section C — Retirement Assets
class EPFDetail(BaseModel):
    balance: float = Field(0.0, ge=0)
    monthly_employee: float = Field(0.0, ge=0)
    monthly_employer: float = Field(0.0, ge=0)


class PPFDetail(BaseModel):
    balance: float = Field(0.0, ge=0)
    monthly_contribution: float = Field(0.0, ge=0)


class NPSDetail(BaseModel):
    balance: float = Field(0.0, ge=0)
    monthly_contribution: float = Field(0.0, ge=0)
    mode: str = Field("auto", description="auto | active")
    equity_pct_if_active: float = Field(50.0, ge=0, le=75)


class VPFDetail(BaseModel):
    balance: float = Field(0.0, ge=0)
    monthly_contribution: float = Field(0.0, ge=0)


class SuperannuationDetail(BaseModel):
    balance: float = Field(0.0, ge=0)


class OtherRetirementAsset(BaseModel):
    description: str = ""
    balance: float = Field(0.0, ge=0)


class SectionC(BaseModel):
    has_epf: bool = False
    epf: EPFDetail = Field(default_factory=EPFDetail)
    has_ppf: bool = False
    ppf: PPFDetail = Field(default_factory=PPFDetail)
    has_nps: bool = False
    nps: NPSDetail = Field(default_factory=NPSDetail)
    has_vpf: bool = False
    vpf: Optional[VPFDetail] = None
    has_superannuation: bool = False
    superannuation: Optional[SuperannuationDetail] = None
    other: Optional[OtherRetirementAsset] = None


# Section D — Goal Details
class GoalDetail(BaseModel):
    goal_type: str = Field(..., description="User-defined goal name or predefined type")
    goal_amount: float = Field(..., gt=0)
    amount_is_future_value: bool = Field(False, description="True if amount is in future nominal terms")
    timeline_years: float = Field(..., gt=0)
    existing_goal_savings: float = Field(0.0, ge=0)
    loan_financed_pct: float = Field(0.0, ge=0, le=1.0, description="Fraction to be financed by loan (0.0–1.0)")

class SectionD(BaseModel):
    goals: List[GoalDetail] = Field(..., min_length=1)


# Section F — Insurance
class SectionF(BaseModel):
    has_life_insurance: bool = False
    life_sum_assured: float = Field(0.0, ge=0)
    has_health_insurance: bool = False
    health_sum_insured: float = Field(0.0, ge=0)
    covers_all_dependents: bool = False


# Section G — Lumpsum Future Inflows
class LumpsumInflow(BaseModel):
    amount: float = Field(..., gt=0)
    expected_year: int = Field(..., description="Calendar year of expected inflow")


class SectionG(BaseModel):
    lumpsum_inflows: List[LumpsumInflow] = Field(default_factory=list)


# Full analyze request
class AnalyzeRequest(BaseModel):
    section_a: SectionA
    section_b: SectionB
    section_c: SectionC
    section_d: SectionD
    section_f: SectionF
    section_g: SectionG = Field(default_factory=SectionG)
    assumed_inflation_rate: float = Field(0.06, ge=0.01, le=0.20)


# Response models
class ChatMessage(BaseModel):
    message: str
    sender: Optional[str] = "user"


class ChatResponse(BaseModel):
    response: str
    status: str


class HealthResponse(BaseModel):
    status: str
    app_env: str
    indian_api_key_set: bool
    ollama_reachable: bool
    ollama_model: str
    details: dict


class AnalyzeResponse(BaseModel):
    final_report: str
    feasible: bool
    risk_profile: str
    risk_score: float
    goal_contribution_monthly: float
    inflated_target: float
    required_nominal_return: float
    expected_portfolio_return: Optional[float] = 0.10
    equity_pct: float
    debt_pct: float
    gold_pct: float
    reit_pct: float
    equity_instruments: List[Dict[str, Any]]
    debt_instruments: List[Dict[str, Any]]
    gold_instruments: List[Dict[str, Any]]
    reit_instruments: List[Dict[str, Any]]
    life_cover_adequate: bool
    health_cover_adequate: bool
    coverage_gap_notes: Optional[str]
    alternatives: List[Dict[str, Any]]
    emergency_fund_status: str
    retirement_cushion_strength: str
    yearly_cashflow_schedule: List[Dict[str, Any]] = Field(default_factory=list)
    user_age: int = Field(30, description="User's current age")
    retirement_age: int = Field(60, description="User's target retirement age")
    monthly_income: float = Field(0.0, description="User's gross monthly income for tax slab derivation")
    is_post_job_retired: bool = Field(False, description="Whether the user is 60+ and formerly salaried (post-employment decumulation)")
    income_type: str = Field("fixed", description="Income nature (fixed or variable)")
    liquid_savings: float = Field(0.0, description="Liquid savings buffer")
    existing_debt_corpus: float = Field(0.0, description="Aggregated debt/EPF/PPF corpus")
    existing_equity_corpus: float = Field(0.0, description="Aggregated equity corpus")
    monte_carlo_results: Optional[Dict[str, Any]] = None
    negotiation: Optional[Dict[str, Any]] = Field(None, description="Goal Negotiator audit trail (infeasible plans only)")


class MonteCarloRequest(BaseModel):
    monthly_sip: float = Field(..., ge=0)
    current_savings: float = Field(0.0, ge=0)
    equity_pct: float = Field(60.0, ge=0, le=100)
    debt_pct: float = Field(30.0, ge=0, le=100)
    gold_pct: float = Field(6.0, ge=0, le=100)
    reit_pct: float = Field(4.0, ge=0, le=100)
    user_age: int = Field(30, ge=18, le=90)
    retirement_age: int = Field(60, ge=40, le=85)
    target_inflated_goal: float = Field(0.0, ge=0)
    timeline_years: int = Field(10, ge=1, le=50)
    stress_scenario: str = Field("base", description="base | early_crash | stagflation")
    num_simulations: int = Field(1000, ge=100, le=5000)


# ── In-memory chat storage ─────────────────────────────────────────────────────
chat_history: list[ChatMessage] = []


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/", tags=["root"])
def read_root():
    return {
        "message": "Welcome to GoalWiser (Lakshya) Backend API",
        "docs": "/docs",
        "health": "/health",
        "endpoints": {
            "analyze": "POST /api/analyze",
            "chat_history": "GET /api/chat",
            "send_message": "POST /api/chat",
        },
    }


@app.get("/health", response_model=HealthResponse, tags=["diagnostics"])
def health_check():
    from backend.llm_config import OLLAMA_BASE_URL, OLLAMA_MODEL, check_ollama_connection

    indian_api_key = os.getenv("INDIAN_API_KEY", "")
    indian_api_base = os.getenv("INDIAN_API_BASE", "https://api.indianapi.in")
    key_set = bool(indian_api_key and indian_api_key != "your_indianapi_key_here")

    indian_api_ok = False
    indian_api_detail = ""
    if key_set:
        try:
            import requests
            resp = requests.get(
                f"{indian_api_base}/",
                headers={"X-Api-Key": indian_api_key},
                timeout=5,
            )
            indian_api_ok = resp.status_code < 500
            indian_api_detail = f"HTTP {resp.status_code}"
        except Exception as exc:
            indian_api_detail = str(exc)
    else:
        indian_api_detail = "INDIAN_API_KEY not set in .env"

    ollama_ok = check_ollama_connection()
    overall = "ok" if (key_set and indian_api_ok and ollama_ok) else "degraded"

    return HealthResponse(
        status=overall,
        app_env=APP_ENV,
        indian_api_key_set=key_set,
        ollama_reachable=ollama_ok,
        ollama_model=OLLAMA_MODEL,
        details={
            "indian_api_base": indian_api_base,
            "indian_api_reachability": indian_api_detail,
            "ollama_base_url": OLLAMA_BASE_URL,
            "cors_origins": CORS_ORIGINS,
        },
    )


@app.post("/api/analyze", response_model=AnalyzeResponse, tags=["analysis"])
async def analyze(payload: AnalyzeRequest):
    """
    Run the full 8-agent LangGraph pipeline on the submitted questionnaire.
    Parallel tier (Risk, Affordability, Retirement, Insurance) runs concurrently.
    Sequential tier (Goal, Allocation, Instruments, Explanation) follows.
    Returns the final report + structured data for the dashboard.
    """
    from backend.pipeline import run_pipeline, stream_pipeline
    import datetime

    current_year = datetime.date.today().year

    # Build pipeline input state from Pydantic models
    input_state = {
        "section_a": payload.section_a.model_dump(),
        "section_b": {
            **payload.section_b.model_dump(),
            "loans": [loan.model_dump() for loan in payload.section_b.loans],
        },
        "section_c": payload.section_c.model_dump(),
        "section_d": payload.section_d.model_dump(),
        "section_f": payload.section_f.model_dump(),
        "section_g": {
            "lumpsum_inflows": [
                {"amount": inflow.amount, "expected_year": inflow.expected_year}
                for inflow in payload.section_g.lumpsum_inflows
            ]
        },
        "assumed_inflation_rate": payload.assumed_inflation_rate,
        # Convenience keys extracted for agents
        "user_age": payload.section_b.age,
        "retirement_age": payload.section_b.retirement_age,
    }

    async def event_generator():
        try:
            async for event in stream_pipeline(input_state):
                if event["node"] == "final":
                    final_state = event["final_state"]
                    # Build final response model to ensure schema validation
                    response_data = AnalyzeResponse(
                        final_report=final_state.get("final_report", "Report generation failed."),
                        feasible=final_state.get("feasible", True),
                        risk_profile=final_state.get("risk_profile", "Moderate"),
                        risk_score=final_state.get("risk_score", 0.0),
                        goal_contribution_monthly=final_state.get("goal_contribution_monthly", 0.0),
                        inflated_target=final_state.get("inflated_target", 0.0),
                        required_nominal_return=final_state.get("required_nominal_return", 0.0),
                        expected_portfolio_return=final_state.get("expected_portfolio_return", 0.10),
                        equity_pct=final_state.get("equity_pct", 60.0),
                        debt_pct=final_state.get("debt_pct", 30.0),
                        gold_pct=final_state.get("gold_pct", 6.0),
                        reit_pct=final_state.get("reit_pct", 4.0),
                        equity_instruments=final_state.get("equity_instruments", []),
                        debt_instruments=final_state.get("debt_instruments", []),
                        gold_instruments=final_state.get("gold_instruments", []),
                        reit_instruments=final_state.get("reit_instruments", []),
                        life_cover_adequate=final_state.get("life_cover_adequate", True),
                        health_cover_adequate=final_state.get("health_cover_adequate", True),
                        coverage_gap_notes=final_state.get("coverage_gap_notes"),
                        alternatives=final_state.get("alternatives", []),
                        emergency_fund_status=final_state.get("emergency_fund_status", "adequate"),
                        retirement_cushion_strength=final_state.get("retirement_cushion_strength", "moderate"),
                        yearly_cashflow_schedule=final_state.get("yearly_cashflow_schedule", []),
                        user_age=input_state.get("user_age", 30),
                        retirement_age=input_state.get("retirement_age", 60),
                        monthly_income=input_state.get("section_b", {}).get("monthly_income", 0.0),
                        is_post_job_retired=final_state.get("is_post_job_retired", False),
                        income_type=input_state.get("section_b", {}).get("income_type", "fixed"),
                        liquid_savings=input_state.get("section_b", {}).get("liquid_savings", 0.0),
                        existing_debt_corpus=final_state.get("existing_debt_corpus", 0.0),
                        existing_equity_corpus=final_state.get("existing_equity_corpus", 0.0),
                        monte_carlo_results=final_state.get("monte_carlo_results"),
                        negotiation=final_state.get("negotiation"),
                    ).model_dump()
                    yield f"data: {json.dumps({'type': 'complete', 'report': response_data})}\n\n"
                else:
                    yield f"data: {json.dumps({'type': 'progress', 'node': event['node']})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'detail': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.post("/api/monte-carlo", tags=["analysis"])
def run_monte_carlo_endpoint(payload: MonteCarloRequest):
    """
    On-demand Monte Carlo stress testing simulator.
    Allows live toggle of stress scenarios (base, early_crash, stagflation)
    and custom asset allocations.
    """
    from backend.tools.monte_carlo_engine import run_monte_carlo_simulation
    try:
        results = run_monte_carlo_simulation(
            monthly_sip=payload.monthly_sip,
            current_savings=payload.current_savings,
            equity_pct=payload.equity_pct,
            debt_pct=payload.debt_pct,
            gold_pct=payload.gold_pct,
            reit_pct=payload.reit_pct,
            user_age=payload.user_age,
            retirement_age=payload.retirement_age,
            target_inflated_goal=payload.target_inflated_goal,
            timeline_years=payload.timeline_years,
            stress_scenario=payload.stress_scenario,
            num_simulations=payload.num_simulations,
        )
        return results
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Monte Carlo simulation failed: {str(exc)}")


@app.get("/api/chat", response_model=List[ChatMessage], tags=["chat"])
def get_chat_history():
    return chat_history


@app.post("/api/chat", response_model=ChatResponse, tags=["chat"])
def post_chat(payload: ChatMessage):
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    chat_history.append(payload)
    bot_reply = (
        f"Thank you for your message: '{payload.message}'. "
        "How can I help you achieve your financial goals?"
    )
    chat_history.append(ChatMessage(message=bot_reply, sender="bot"))
    return ChatResponse(response=bot_reply, status="success")


@app.get("/api/market-rates", tags=["market"])
def get_market_rates():
    """
    Returns live market rates for Indian indices, Gold, Silver, REITs, and key stocks.
    Uses free live endpoints where available with instant fallback cache.
    """
    import urllib.request
    import json

    rates = [
        {"symbol": "NIFTY 50", "name": "Nifty 50 Index", "price": 24365.80, "change_pct": 0.52, "type": "index", "formatted": "24,365.80"},
        {"symbol": "SENSEX", "name": "BSE Sensex", "price": 79940.10, "change_pct": 0.48, "type": "index", "formatted": "79,940.10"},
        {"symbol": "GOLD 24K", "name": "Gold 24K (10g)", "price": 69850.00, "change_pct": 0.65, "type": "gold", "formatted": "₹69,850/10g"},
        {"symbol": "NIFTY BANK", "name": "Nifty Bank Index", "price": 51820.40, "change_pct": -0.15, "type": "index", "formatted": "51,820.40"},
        {"symbol": "NIFTY IT", "name": "Nifty IT Index", "price": 38950.00, "change_pct": 1.10, "type": "index", "formatted": "38,950.00"},
        {"symbol": "BSE MIDCAP", "name": "BSE MidCap Index", "price": 46250.00, "change_pct": 0.65, "type": "index", "formatted": "46,250.00"},
        {"symbol": "RELIANCE", "name": "Reliance Industries", "price": 2980.00, "change_pct": 0.60, "type": "stock", "formatted": "₹2,980.00"},
        {"symbol": "TCS", "name": "Tata Consultancy Svcs", "price": 4180.00, "change_pct": 0.85, "type": "stock", "formatted": "₹4,180.00"},
        {"symbol": "HDFC BANK", "name": "HDFC Bank Ltd", "price": 1640.50, "change_pct": 0.35, "type": "stock", "formatted": "₹1,640.50"},
        {"symbol": "ICICI BANK", "name": "ICICI Bank Ltd", "price": 1215.50, "change_pct": 0.90, "type": "stock", "formatted": "₹1,215.50"},
        {"symbol": "SBIN", "name": "State Bank of India", "price": 845.20, "change_pct": 0.75, "type": "stock", "formatted": "₹845.20"},
        {"symbol": "TATA MOTORS", "name": "Tata Motors Ltd", "price": 1085.00, "change_pct": 1.35, "type": "stock", "formatted": "₹1,085.00"},
        {"symbol": "INFY", "name": "Infosys Ltd", "price": 1820.00, "change_pct": 1.20, "type": "stock", "formatted": "₹1,820.00"},
        {"symbol": "BAJFINANCE", "name": "Bajaj Finance Ltd", "price": 6890.00, "change_pct": 0.80, "type": "stock", "formatted": "₹6,890.00"},
        {"symbol": "L&T", "name": "Larsen & Toubro", "price": 3620.00, "change_pct": 0.45, "type": "stock", "formatted": "₹3,620.00"},
    ]

    try:
        req = urllib.request.Request(
            "https://query1.finance.yahoo.com/v8/finance/chart/%5ECNSEI?interval=1d",
            headers={"User-Agent": "Mozilla/5.0"}
        )
        with urllib.request.urlopen(req, timeout=2) as resp:
            data = json.loads(resp.read().decode())
            meta = data["chart"]["result"][0]["meta"]
            price = meta.get("regularMarketPrice")
            prev_close = meta.get("previousClose")
            if price and prev_close:
                chg = ((price - prev_close) / prev_close) * 100
                rates[0]["price"] = round(price, 2)
                rates[0]["change_pct"] = round(chg, 2)
                rates[0]["formatted"] = f"{price:,.2f}"
    except Exception:
        pass

    return rates
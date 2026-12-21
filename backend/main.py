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
        "Goal-based planning for India: what a goal may cost, what to set aside, "
        "an asset mix of mutual fund categories, and popular AMCs."
    ),
)

# ── CORS ────────────────────────────────────────────────────────────────────
_raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173,http://localhost:5174")
CORS_ORIGINS: list[str] = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    # In development also accept any local port (Vite moves when 5173 is taken).
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+" if APP_ENV == "development" else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from backend.database import init_db
from backend.auth import router as auth_router
app.include_router(auth_router)


@app.on_event("startup")
async def on_startup():
    await init_db()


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
    popular_amcs: List[str] = Field(default_factory=list)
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
    debt_pct: float = Field(34.0, ge=0, le=100)
    gold_pct: float = Field(6.0, ge=0, le=100)
    reit_pct: float = Field(0.0, ge=0, le=100)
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

    ollama_ok = check_ollama_connection()
    overall = "ok" if ollama_ok else "degraded"

    return HealthResponse(
        status=overall,
        app_env=APP_ENV,
        ollama_reachable=ollama_ok,
        ollama_model=OLLAMA_MODEL,
        details={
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
                        debt_pct=final_state.get("debt_pct", 34.0),
                        gold_pct=final_state.get("gold_pct", 6.0),
                        reit_pct=final_state.get("reit_pct", 0.0),
                        equity_instruments=final_state.get("equity_instruments", []),
                        debt_instruments=final_state.get("debt_instruments", []),
                        gold_instruments=final_state.get("gold_instruments", []),
                        reit_instruments=final_state.get("reit_instruments", []),
                        popular_amcs=final_state.get("popular_amcs", []),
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

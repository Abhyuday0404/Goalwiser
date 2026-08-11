import os
from pathlib import Path

# Load .env from the Goalwiser project root before anything else
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=_ENV_FILE, override=False)
except ImportError:
    pass  # dotenv not installed; env vars must already be in the shell environment

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

# ── App ───────────────────────────────────────────────────────────────────────
APP_ENV: str = os.getenv("APP_ENV", "development")

app = FastAPI(
    title="GoalWiser (Lakshya) — Backend API",
    version="0.1.0",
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
    allow_origins=CORS_ORIGINS if APP_ENV == "production" else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Models ────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    message: str
    sender: Optional[str] = "user"


class ChatResponse(BaseModel):
    response: str
    status: str


class HealthResponse(BaseModel):
    status: str                      # "ok" | "degraded" | "error"
    app_env: str
    indian_api_key_set: bool
    ollama_reachable: bool
    ollama_model: str
    details: dict


# ── In-memory chat storage (placeholder until DB wired) ───────────────────────
chat_history: list[ChatMessage] = []


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/", tags=["root"])
def read_root():
    return {
        "message": "Welcome to GoalWiser (Lakshya) Backend API",
        "docs": "/docs",
        "health": "/health",
        "endpoints": {
            "chat_history": "GET /api/chat",
            "send_message":  "POST /api/chat",
        },
    }


@app.get("/health", response_model=HealthResponse, tags=["diagnostics"])
def health_check():
    """
    Checks that all external dependencies are reachable:
      - IndianAPI (INDIAN_API_KEY set, base URL reachable)
      - Ollama (local LLM runtime)
    Returns HTTP 200 always; check `status` field in body for overall health.
    """
    from backend.llm_config import OLLAMA_BASE_URL, OLLAMA_MODEL, check_ollama_connection

    indian_api_key = os.getenv("INDIAN_API_KEY", "")
    indian_api_base = os.getenv("INDIAN_API_BASE", "https://api.indianapi.in")
    key_set = bool(indian_api_key and indian_api_key != "your_indianapi_key_here")

    # Quick reachability check for IndianAPI base URL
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
            # Any 2xx or 4xx response means the server is up (4xx = bad endpoint but reachable)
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


@app.get("/api/chat", response_model=List[ChatMessage], tags=["chat"])
def get_chat_history():
    """Return in-memory chat history (placeholder until DB is wired)."""
    return chat_history


@app.post("/api/chat", response_model=ChatResponse, tags=["chat"])
def post_chat(payload: ChatMessage):
    """Accept a user message and return a placeholder bot reply."""
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    chat_history.append(payload)

    bot_reply = (
        f"Thank you for your message: '{payload.message}'. "
        "How can I help you achieve your financial goals?"
    )
    chat_history.append(ChatMessage(message=bot_reply, sender="bot"))

    return ChatResponse(response=bot_reply, status="success")
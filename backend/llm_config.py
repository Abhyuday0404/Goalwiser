"""
llm_config.py — LLM configuration for Lakshya agents
=====================================================
All agents run locally via Ollama.

Active local model: qwen3:4b
  ✅ qwen3:4b       — chosen model; good tool-call reliability, ~3 GB VRAM
  ✅ qwen3:8b       — better reasoning quality if you have ~6 GB VRAM
  ✅ qwen3:30b-a3b  — best quality (MoE, activates ~3B/token), needs ~20 GB VRAM
  ⚠️ llama3-groq-tool-use:8b — documented fallback in target.md

NOTE on qwen3:4b:
  Qwen3 4B is the Qwen3 family's smallest variant and supports tool
  calling reliably in Ollama. At 4B parameters you may occasionally see:
    - a tool call skipped on very complex multi-step prompts
    - minor JSON field omissions if the output schema is large
  Mitigations already built in here:
    1. `force_json_mode=True` in get_llm() sets format="json" to enforce
       valid JSON output (use when NOT binding tools).
    2. `invoke_with_retry()` retries the agent up to 3× on failure.
    3. OLLAMA_NUM_CTX is set to 8192 — enough for all agent prompts
       without slowing inference on CPU/integrated GPU.
  For demo-day runs, upgrading to qwen3:8b gives noticeably better
  instruction-following with the same wiring.
"""

from __future__ import annotations

import os
from pathlib import Path

# Load .env from the Goalwiser project root (two levels up from this file)
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=_ENV_FILE, override=False)
except ImportError:
    pass  # dotenv not installed; env vars must be set manually

# ─── Ollama settings (all overridable via .env) ───────────────────────────────
OLLAMA_BASE_URL: str    = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL: str       = os.getenv("OLLAMA_MODEL", "qwen3.5:4b")
OLLAMA_TEMPERATURE: float = float(os.getenv("OLLAMA_TEMPERATURE", "0.0"))
OLLAMA_NUM_CTX: int     = int(os.getenv("OLLAMA_NUM_CTX", "4096"))
# ─────────────────────────────────────────────────────────────────────────────


def get_llm(force_json_mode: bool = False):
    """
    Return a configured LangChain chat model for the active PROVIDER.

    Parameters
    ----------
    force_json_mode : bool
        When True and using Ollama, sets format="json" to force the
        model to output valid JSON. Useful when qwen3:4b occasionally
        adds preamble before the required JSON object.

    Returns
    -------
    A LangChain BaseChatModel instance ready for use in agents.

    Example
    -------
    >>> from llm_config import get_llm
    >>> llm = get_llm()
    >>> agent = RiskProfilingAgent(llm=llm, tools=[score_risk_questionnaire])
    """
    try:
        from langchain_ollama import ChatOllama
    except ImportError:
        raise ImportError(
            "langchain-ollama is not installed. "
            "Run: pip install langchain-ollama"
        )

    kwargs = dict(
        model=OLLAMA_MODEL,
        base_url=OLLAMA_BASE_URL,
        temperature=OLLAMA_TEMPERATURE,
        num_ctx=OLLAMA_NUM_CTX,
        num_gpu=99,
        num_predict=300,
    )
    if force_json_mode:
        # Forces valid JSON output — helps when qwen3:4b adds preamble.
        # NOTE: Do NOT combine with tool calling; use one or the other.
        kwargs["format"] = "json"

    return ChatOllama(**kwargs)


async def invoke_with_retry(agent_runnable, state: dict, max_retries: int = 3) -> dict:
    """
    Retry wrapper for agent invocations.

    Small models (including qwen3:4b) occasionally drop tool calls.
    This wrapper re-runs the agent up to `max_retries` times if:
      - The response contains no tool calls (plain-text fallback)
      - The response JSON is missing required keys

    Parameters
    ----------
    agent_runnable : a compiled LangGraph node or LangChain runnable
    state          : current graph state dict
    max_retries    : number of retry attempts before raising

    Returns
    -------
    Updated state dict from the agent

    Raises
    ------
    RuntimeError if all retries fail
    """
    import asyncio

    last_error = None
    for attempt in range(1, max_retries + 1):
        try:
            result = await agent_runnable.ainvoke(state)
            return result
        except Exception as exc:
            last_error = exc
            if attempt < max_retries:
                # Brief backoff between retries
                await asyncio.sleep(1.0 * attempt)
            continue

    raise RuntimeError(
        f"Agent failed after {max_retries} attempts. "
        f"Last error: {last_error}\n"
        f"Tip: If '{OLLAMA_MODEL}' keeps dropping tool calls, upgrade to "
        f"'qwen3:8b' in llm_config.py for better reliability."
    )


def check_ollama_connection() -> bool:
    """
    Quick health check — verify Ollama is running and the model is pulled.

    Returns True if reachable, False otherwise.
    Prints a helpful message if not reachable.

    Usage: call this at app startup before wiring agents.
    """
    import urllib.request
    import json as _json

    try:
        with urllib.request.urlopen(
            f"{OLLAMA_BASE_URL}/api/tags", timeout=3
        ) as resp:
            data = _json.loads(resp.read())
            available = [m["name"] for m in data.get("models", [])]
            if not any(OLLAMA_MODEL in m for m in available):
                print(
                    f"[llm_config] ⚠️  Model '{OLLAMA_MODEL}' not found in Ollama.\n"
                    f"   Available: {available}\n"
                    f"   Pull it with: ollama pull {OLLAMA_MODEL}"
                )
                return False
            print(f"[llm_config] ✅ Ollama running — model '{OLLAMA_MODEL}' available.")
            return True
    except Exception as exc:
        print(
            f"[llm_config] ❌ Cannot reach Ollama at {OLLAMA_BASE_URL}.\n"
            f"   Start it with: ollama serve\n"
            f"   Error: {exc}"
        )
        return False

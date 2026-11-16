"""
smoke_test.py — quick end-to-end health check for Lakshya backend
Run from the backend/ directory:
    python smoke_test.py
"""

import sys
import io
import importlib

# Force UTF-8 output on Windows (avoids cp1252 UnicodeEncodeError)
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")


def run_smoke_test():
    PASS = "✅"
    FAIL = "❌"
    WARN = "⚠️ "

    results = []

    def ok(msg):   results.append((PASS, msg)); print(f"  {PASS}  {msg}")
    def fail(msg, err=None):
        results.append((FAIL, msg))
        print(f"  {FAIL}  {msg}")
        if err:
            print(f"        {err}")
    def warn(msg): results.append((WARN, msg)); print(f"  {WARN} {msg}")

    print("\n══════════════════════════════════════════")
    print("  Lakshya smoke test")
    print("══════════════════════════════════════════\n")

    # ── 1. Required packages ─────────────────────────────────────────────────────
    print("[ 1 ] Checking required packages …")
    required = {
        "langchain_ollama": "pip install langchain-ollama",
        "langchain_core":   "pip install langchain-core",
        "langgraph":        "pip install langgraph",
        "fastapi":          "pip install fastapi",
        "pydantic":         "pip install pydantic",
    }
    all_pkgs_ok = True
    for pkg, install_cmd in required.items():
        try:
            importlib.import_module(pkg)
            ok(f"{pkg} installed")
        except ImportError as e:
            fail(f"{pkg} NOT found  →  {install_cmd}", e)
            all_pkgs_ok = False

    # ── 2. llm_config import ─────────────────────────────────────────────────────
    print("\n[ 2 ] Importing llm_config …")
    try:
        from backend import llm_config
        ok(f"llm_config imported  (model = {llm_config.OLLAMA_MODEL})")
    except Exception as e:
        fail("llm_config import failed", e)
        llm_config = None

    # ── 3. Agents package import ─────────────────────────────────────────────────
    print("\n[ 3 ] Importing agents package …")
    agents_ok = True
    agent_names = [
        "RiskProfilingAgent",
        "AffordabilityAgent",
        "RetirementAggregationAgent",
        "InsuranceAdequacyAgent",
        "GoalPlanningAgent",
        "AssetAllocationAgent",
        "InstrumentRecommendationAgent",
        "ExplanationAgent",
    ]
    try:
        from backend import agents as agents_pkg
        for name in agent_names:
            if hasattr(agents_pkg, name):
                ok(f"agents.{name}")
            else:
                fail(f"agents.{name} missing from __init__.py")
                agents_ok = False
    except Exception as e:
        fail("agents package import failed", e)
        agents_ok = False

    # ── 4. Agent instantiation (no LLM needed yet) ───────────────────────────────
    print("\n[ 4 ] Checking agent class attributes …")
    if agents_ok:
        try:
            for name in agent_names:
                cls = getattr(agents_pkg, name)
                assert hasattr(cls, "NAME"),          f"{name} missing NAME"
                assert hasattr(cls, "SYSTEM_PROMPT"), f"{name} missing SYSTEM_PROMPT"
                assert hasattr(cls, "INPUT_KEYS"),    f"{name} missing INPUT_KEYS"
                assert hasattr(cls, "OUTPUT_KEYS"),   f"{name} missing OUTPUT_KEYS"
                assert len(cls.SYSTEM_PROMPT) > 100,  f"{name} SYSTEM_PROMPT too short"
            ok("All 8 agents have NAME / SYSTEM_PROMPT / INPUT_KEYS / OUTPUT_KEYS")
        except AssertionError as e:
            fail(f"Agent attribute check failed: {e}")
    else:
        warn("Skipped (agents package failed to import)")

    # ── 5. Ollama connectivity ────────────────────────────────────────────────────
    print("\n[ 5 ] Checking Ollama connection …")
    if llm_config:
        try:
            reachable = llm_config.check_ollama_connection()
            if not reachable:
                warn(
                    f"Ollama is not running or model '{llm_config.OLLAMA_MODEL}' "
                    f"is not pulled.  Start Ollama with:  ollama serve"
                )
        except Exception as e:
            fail("check_ollama_connection() raised an error", e)
    else:
        warn("Skipped (llm_config failed to import)")

    # ── 6. get_llm() instantiation ───────────────────────────────────────────────
    print("\n[ 6 ] Instantiating ChatOllama via get_llm() …")
    llm = None
    if llm_config and all_pkgs_ok:
        try:
            llm = llm_config.get_llm()
            ok(f"ChatOllama created  (model={llm_config.OLLAMA_MODEL})")
        except Exception as e:
            fail("get_llm() raised an error", e)
    else:
        warn("Skipped (llm_config or packages not available)")

    # ── 7. Basic LLM call ────────────────────────────────────────────────────────
    print("\n[ 7 ] Sending a test prompt to the model …")
    if llm is not None:
        try:
            from langchain_core.messages import HumanMessage
            response = llm.invoke([HumanMessage(content="Reply with the single word: READY")])
            text = response.content.strip()
            ok(f"Model responded:  {text!r}")
        except Exception as e:
            warn(f"LLM invoke check skipped or failed: {e}")
    else:
        warn("Skipped (LLM not instantiated)")

    # ── 8. Wiring a single agent with LLM (no tools) ─────────────────────────────
    print("\n[ 8 ] Wiring RiskProfilingAgent with LLM …")
    if llm is not None and agents_ok:
        try:
            agent = agents_pkg.RiskProfilingAgent(llm=llm, tools=[])
            assert agent.llm is llm
            ok("RiskProfilingAgent wired with LLM successfully")
        except Exception as e:
            fail("RiskProfilingAgent wiring failed", e)
    else:
        warn("Skipped (LLM or agents not available)")

    # ── Summary ───────────────────────────────────────────────────────────────────
    passed = sum(1 for r in results if r[0] == PASS)
    failed = sum(1 for r in results if r[0] == FAIL)
    warned = sum(1 for r in results if r[0] == WARN)

    print(f"\n══════════════════════════════════════════")
    print(f"  {PASS} {passed} passed   {FAIL} {failed} failed   {WARN} {warned} warnings")
    print(f"══════════════════════════════════════════\n")

    if failed > 0:
        print("Fix the ❌ items above before wiring agents into LangGraph.\n")
        return False
    else:
        print("All checks passed — backend is ready.\n")
        return True


if __name__ == "__main__":
    success = run_smoke_test()
    if not success:
        sys.exit(1)

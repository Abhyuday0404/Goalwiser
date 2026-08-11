"""
fd_rates.py — PostgreSQL-backed FD rate store for Goalwiser
============================================================
Stores one row per (bank_name, tenure_months) combination.
Rows are UPSERTED (not appended) on each refresh — this is a
current-snapshot table, not a history log.

Design rationale
----------------
The Instrument Recommendation Agent only needs TODAY's best FD rate
for a given tenure — it does not reason about rate trends. A flat
upsert table (one row per bank/tenure, refreshed in-place) is therefore
the correct design: simpler schema, no history clutter, and instant lookups.
A last_updated column provides transparency ("when was this rate recorded?")
without the overhead of a full history log.

If trend-based reasoning is added in future work, migrate to an append-only
table at that point — do not add the complexity pre-emptively now.

Table DDL (run once against your PostgreSQL database)
-----------------------------------------------------
    CREATE TABLE IF NOT EXISTS fd_rates (
        bank_name       VARCHAR(80)    NOT NULL,
        tenure_months   INT            NOT NULL,
        interest_rate   DECIMAL(5,2)   NOT NULL,
        senior_rate     DECIMAL(5,2),
        last_updated    DATE           NOT NULL DEFAULT CURRENT_DATE,
        source          VARCHAR(20)    NOT NULL DEFAULT 'manual',
        PRIMARY KEY (bank_name, tenure_months)
    );

Usage
-----
    from backend.tools.fd_rates import get_fd_rates, upsert_fd_rates

    # Lookup (returns list of dicts, falls back to static data if DB unavailable)
    rates = get_fd_rates()                          # all banks/tenures
    rates = get_fd_rates(bank_name="HDFC Bank")     # one bank
    rates = get_fd_rates(tenure_months=12)          # all banks, 12-month tenure

    # Insert/update (idempotent — safe to run repeatedly)
    upsert_fd_rates("SBI", {12: (6.8, 7.3), 36: (6.5, 7.0)})
    # Signature: upsert_fd_rates(bank_name, {tenure_months: (rate, senior_rate)})
"""

from __future__ import annotations

import os
from datetime import date
from pathlib import Path
from typing import Optional

# ── DB connection ─────────────────────────────────────────────────────────────
# We use psycopg2 (sync) here to keep the tool layer simple — FastAPI's async
# context is not available in tool functions called by LangGraph agents.
# Install: pip install psycopg2-binary

_ENV_FILE = Path(__file__).resolve().parent.parent.parent / ".env"
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=_ENV_FILE, override=False)
except ImportError:
    pass

DATABASE_URL: str = os.getenv("DATABASE_URL", "")

# Convert asyncpg URL to psycopg2-compatible URL if needed
# asyncpg:  postgresql+asyncpg://user:pass@host:port/db
# psycopg2: postgresql://user:pass@host:port/db
_PSYCOPG2_URL = DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")


def _get_connection():
    """Return a psycopg2 connection, or raise ImportError / OperationalError."""
    import psycopg2
    return psycopg2.connect(_PSYCOPG2_URL)


# ── DDL ───────────────────────────────────────────────────────────────────────

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS fd_rates (
    bank_name       VARCHAR(80)    NOT NULL,
    tenure_months   INT            NOT NULL,
    interest_rate   DECIMAL(5,2)   NOT NULL,
    senior_rate     DECIMAL(5,2),
    last_updated    DATE           NOT NULL DEFAULT CURRENT_DATE,
    source          VARCHAR(20)    NOT NULL DEFAULT 'manual',
    PRIMARY KEY (bank_name, tenure_months)
);
"""


def ensure_table() -> None:
    """Create the fd_rates table if it does not already exist."""
    try:
        conn = _get_connection()
        with conn:
            with conn.cursor() as cur:
                cur.execute(CREATE_TABLE_SQL)
        conn.close()
    except Exception as exc:
        print(f"[fd_rates] ⚠️  Could not create table: {exc}")


# ── Write ─────────────────────────────────────────────────────────────────────

def upsert_fd_rates(
    bank_name: str,
    rates: dict[int, tuple[float, Optional[float]]],
    source: str = "manual",
) -> int:
    """
    Insert or update FD rates for a given bank.

    Parameters
    ----------
    bank_name : str
        Bank name exactly as you want it stored/displayed.
    rates : dict[int, tuple[float, float | None]]
        Mapping of tenure_months → (interest_rate_pct, senior_rate_pct).
        Set senior_rate_pct to None if not available.
    source : str
        "manual" or "scraped" — informational only.

    Returns
    -------
    int — number of rows upserted.

    Example
    -------
    >>> upsert_fd_rates("SBI", {
    ...     12: (6.8, 7.3),
    ...     36: (6.5, 7.0),
    ...     60: (6.5, 7.0),
    ... })
    """
    UPSERT_SQL = """
        INSERT INTO fd_rates (bank_name, tenure_months, interest_rate, senior_rate,
                              last_updated, source)
        VALUES (%s, %s, %s, %s, %s, %s)
        ON CONFLICT (bank_name, tenure_months)
        DO UPDATE SET
            interest_rate = EXCLUDED.interest_rate,
            senior_rate   = EXCLUDED.senior_rate,
            last_updated  = EXCLUDED.last_updated,
            source        = EXCLUDED.source;
    """
    today = date.today()
    count = 0
    try:
        conn = _get_connection()
        with conn:
            with conn.cursor() as cur:
                for tenure_months, (rate, senior_rate) in rates.items():
                    cur.execute(UPSERT_SQL,
                                (bank_name, tenure_months, rate, senior_rate,
                                 today, source))
                    count += 1
        conn.close()
        print(f"[fd_rates] ✅ Upserted {count} rate(s) for {bank_name}")
    except Exception as exc:
        print(f"[fd_rates] ⚠️  Upsert failed for {bank_name}: {exc}")
    return count


# ── Read ──────────────────────────────────────────────────────────────────────

def get_fd_rates(
    bank_name: Optional[str] = None,
    tenure_months: Optional[int] = None,
) -> list[dict]:
    """
    Retrieve FD rates from the database.

    Parameters
    ----------
    bank_name     : optional filter — if None, returns all banks
    tenure_months : optional filter — if None, returns all tenures

    Returns
    -------
    list of dicts, each with keys:
        bank_name, tenure_months, interest_rate, senior_rate,
        last_updated, source

    Falls back to static estimates if the database is unreachable.

    Example
    -------
    >>> get_fd_rates()                          # all rows
    >>> get_fd_rates(bank_name="HDFC Bank")     # one bank, all tenures
    >>> get_fd_rates(tenure_months=12)          # all banks, 12-month tenure
    """
    QUERY = """
        SELECT bank_name, tenure_months, interest_rate, senior_rate,
               last_updated, source
        FROM fd_rates
        WHERE (%s IS NULL OR bank_name = %s)
          AND (%s IS NULL OR tenure_months = %s)
        ORDER BY bank_name, tenure_months;
    """
    try:
        conn = _get_connection()
        with conn.cursor() as cur:
            cur.execute(QUERY, (bank_name, bank_name, tenure_months, tenure_months))
            cols = [desc[0] for desc in cur.description]
            rows = [dict(zip(cols, row)) for row in cur.fetchall()]
        conn.close()

        if rows:
            # Normalize Decimal → float for JSON serialisation
            for row in rows:
                row["interest_rate"] = float(row["interest_rate"])
                if row["senior_rate"] is not None:
                    row["senior_rate"] = float(row["senior_rate"])
                if hasattr(row["last_updated"], "isoformat"):
                    row["last_updated"] = row["last_updated"].isoformat()
            return rows

    except Exception as exc:
        print(f"[fd_rates] ⚠️  DB read failed: {exc}")

    # ── Static fallback ───────────────────────────────────────────────────────
    # Used when the database is unreachable (dev machines without Postgres,
    # demo-day if DB connection drops, etc.). Verified rates as of Aug 2026.
    print("[fd_rates] ℹ️  Using static FD rate fallback.")
    _D = "2026-08-01"  # last_updated date for all static entries
    fallback = [
        # ── SBI ──────────────────────────────────────────────────────────────
        {"bank_name": "SBI", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "SBI", "tenure_months": 36, "interest_rate": 6.30, "senior_rate": 6.80, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "SBI", "tenure_months": 60, "interest_rate": 6.05, "senior_rate": 7.05, "last_updated": _D, "source": "static_fallback"},
        # ── HDFC Bank ─────────────────────────────────────────────────────────
        {"bank_name": "HDFC Bank", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "HDFC Bank", "tenure_months": 36, "interest_rate": 6.45, "senior_rate": 6.95, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "HDFC Bank", "tenure_months": 60, "interest_rate": 6.40, "senior_rate": 6.90, "last_updated": _D, "source": "static_fallback"},
        # ── ICICI Bank ────────────────────────────────────────────────────────
        {"bank_name": "ICICI Bank", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "ICICI Bank", "tenure_months": 36, "interest_rate": 6.45, "senior_rate": 6.95, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "ICICI Bank", "tenure_months": 60, "interest_rate": 6.50, "senior_rate": 7.10, "last_updated": _D, "source": "static_fallback"},
        # ── Punjab National Bank ──────────────────────────────────────────────
        {"bank_name": "Punjab National Bank", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Punjab National Bank", "tenure_months": 36, "interest_rate": 6.30, "senior_rate": 6.80, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Punjab National Bank", "tenure_months": 60, "interest_rate": 6.10, "senior_rate": 6.60, "last_updated": _D, "source": "static_fallback"},
        # ── Axis Bank ─────────────────────────────────────────────────────────
        {"bank_name": "Axis Bank", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Axis Bank", "tenure_months": 36, "interest_rate": 6.60, "senior_rate": 7.10, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Axis Bank", "tenure_months": 60, "interest_rate": 6.60, "senior_rate": 7.35, "last_updated": _D, "source": "static_fallback"},
        # ── Bank of Baroda ────────────────────────────────────────────────────
        {"bank_name": "Bank of Baroda", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Bank of Baroda", "tenure_months": 36, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Bank of Baroda", "tenure_months": 60, "interest_rate": 6.30, "senior_rate": 6.90, "last_updated": _D, "source": "static_fallback"},
        # ── Canara Bank ───────────────────────────────────────────────────────
        {"bank_name": "Canara Bank", "tenure_months": 12, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Canara Bank", "tenure_months": 36, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Canara Bank", "tenure_months": 60, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        # ── Kotak Mahindra Bank ───────────────────────────────────────────────
        {"bank_name": "Kotak Mahindra Bank", "tenure_months": 12, "interest_rate": 6.35, "senior_rate": 6.85, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Kotak Mahindra Bank", "tenure_months": 36, "interest_rate": 6.40, "senior_rate": 6.90, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Kotak Mahindra Bank", "tenure_months": 60, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
        # ── Union Bank of India ───────────────────────────────────────────────
        {"bank_name": "Union Bank of India", "tenure_months": 12, "interest_rate": 6.20, "senior_rate": 6.70, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Union Bank of India", "tenure_months": 36, "interest_rate": 6.10, "senior_rate": 6.60, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Union Bank of India", "tenure_months": 60, "interest_rate": 6.00, "senior_rate": 6.50, "last_updated": _D, "source": "static_fallback"},
        # ── IndusInd Bank ─────────────────────────────────────────────────────
        {"bank_name": "IndusInd Bank", "tenure_months": 12, "interest_rate": 6.75, "senior_rate": 7.25, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "IndusInd Bank", "tenure_months": 36, "interest_rate": 7.00, "senior_rate": 7.50, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "IndusInd Bank", "tenure_months": 60, "interest_rate": 6.65, "senior_rate": 7.15, "last_updated": _D, "source": "static_fallback"},
        # ── IDFC First Bank ───────────────────────────────────────────────────
        {"bank_name": "IDFC First Bank", "tenure_months": 12, "interest_rate": 6.50, "senior_rate": 7.00, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "IDFC First Bank", "tenure_months": 36, "interest_rate": 7.35, "senior_rate": 7.85, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "IDFC First Bank", "tenure_months": 60, "interest_rate": 6.75, "senior_rate": 7.25, "last_updated": _D, "source": "static_fallback"},
        # ── Yes Bank ──────────────────────────────────────────────────────────
        {"bank_name": "Yes Bank", "tenure_months": 12, "interest_rate": 6.65, "senior_rate": 7.15, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Yes Bank", "tenure_months": 36, "interest_rate": 7.00, "senior_rate": 7.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Yes Bank", "tenure_months": 60, "interest_rate": 6.75, "senior_rate": 7.50, "last_updated": _D, "source": "static_fallback"},
        # ── Bank of Maharashtra ───────────────────────────────────────────────
        {"bank_name": "Bank of Maharashtra", "tenure_months": 12, "interest_rate": 6.20, "senior_rate": 6.70, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Bank of Maharashtra", "tenure_months": 36, "interest_rate": 5.25, "senior_rate": 5.75, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Bank of Maharashtra", "tenure_months": 60, "interest_rate": 5.00, "senior_rate": 5.50, "last_updated": _D, "source": "static_fallback"},
        # ── Indian Bank ───────────────────────────────────────────────────────
        {"bank_name": "Indian Bank", "tenure_months": 12, "interest_rate": 6.10, "senior_rate": 6.60, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Indian Bank", "tenure_months": 36, "interest_rate": 6.05, "senior_rate": 6.55, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "Indian Bank", "tenure_months": 60, "interest_rate": 6.00, "senior_rate": 6.50, "last_updated": _D, "source": "static_fallback"},
        # ── IDBI Bank ─────────────────────────────────────────────────────────
        {"bank_name": "IDBI Bank", "tenure_months": 12, "interest_rate": 6.20, "senior_rate": 6.70, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "IDBI Bank", "tenure_months": 36, "interest_rate": 6.35, "senior_rate": 6.85, "last_updated": _D, "source": "static_fallback"},
        {"bank_name": "IDBI Bank", "tenure_months": 60, "interest_rate": 6.25, "senior_rate": 6.75, "last_updated": _D, "source": "static_fallback"},
    ]
    # Apply filters to fallback too
    if bank_name:
        fallback = [r for r in fallback if r["bank_name"] == bank_name]
    if tenure_months is not None:
        fallback = [r for r in fallback if r["tenure_months"] == tenure_months]
    return fallback

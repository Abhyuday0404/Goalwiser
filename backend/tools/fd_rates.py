"""
fd_rates.py — SQLite-backed FD rate store for Goalwiser
======================================================
Stores one row per (bank_name, tenure_months) combination in SQLite.
Rows are UPSERTED (not appended) on each refresh — this is a
current-snapshot table, not a history log.

Table DDL (SQLite)
------------------
    CREATE TABLE IF NOT EXISTS fd_rates (
        bank_name       TEXT    NOT NULL,
        tenure_months   INTEGER NOT NULL,
        interest_rate   REAL    NOT NULL,
        senior_rate     REAL,
        last_updated    TEXT    NOT NULL DEFAULT (DATE('now')),
        source          TEXT    NOT NULL DEFAULT 'manual',
        PRIMARY KEY (bank_name, tenure_months)
    );
"""

from __future__ import annotations

import os
import sqlite3
from datetime import date
from pathlib import Path
from typing import Optional

# ── SQLite DB Connection ──────────────────────────────────────────────────────
DB_DIR = Path(__file__).resolve().parent.parent
SQLITE_DB_PATH = DB_DIR / "goalwiser.db"


def _get_connection():
    """Return a standard sqlite3 connection."""
    conn = sqlite3.connect(SQLITE_DB_PATH.as_posix(), timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


# ── DDL ───────────────────────────────────────────────────────────────────────

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS fd_rates (
    bank_name       TEXT    NOT NULL,
    tenure_months   INTEGER NOT NULL,
    interest_rate   REAL    NOT NULL,
    senior_rate     REAL,
    last_updated    TEXT    NOT NULL DEFAULT (DATE('now')),
    source          TEXT    NOT NULL DEFAULT 'manual',
    PRIMARY KEY (bank_name, tenure_months)
);
"""


def ensure_table() -> None:
    """Create the fd_rates table in SQLite if it does not already exist."""
    try:
        conn = _get_connection()
        with conn:
            conn.execute(CREATE_TABLE_SQL)
        conn.close()
    except Exception as exc:
        print(f"[fd_rates] [WARN] Could not create table: {exc}")


# ── Write ─────────────────────────────────────────────────────────────────────

def upsert_fd_rates(
    bank_name: str,
    rates: dict[int, tuple[float, Optional[float]]],
    source: str = "manual",
) -> int:
    """
    Insert or update FD rates for a given bank in SQLite.
    """
    ensure_table()
    UPSERT_SQL = """
        INSERT INTO fd_rates (bank_name, tenure_months, interest_rate, senior_rate,
                              last_updated, source)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (bank_name, tenure_months)
        DO UPDATE SET
            interest_rate = excluded.interest_rate,
            senior_rate   = excluded.senior_rate,
            last_updated  = excluded.last_updated,
            source        = excluded.source;
    """
    today = date.today().isoformat()
    count = 0
    try:
        conn = _get_connection()
        with conn:
            for tenure_months, (rate, senior_rate) in rates.items():
                conn.execute(
                    UPSERT_SQL,
                    (bank_name, tenure_months, rate, senior_rate, today, source),
                )
                count += 1
        conn.close()
        print(f"[fd_rates] [OK] Upserted {count} rate(s) for {bank_name} in SQLite")
    except Exception as exc:
        print(f"[fd_rates] [WARN] Upsert failed for {bank_name}: {exc}")
    return count


# ── Read ──────────────────────────────────────────────────────────────────────

def get_fd_rates(
    bank_name: Optional[str] = None,
    tenure_months: Optional[int] = None,
) -> list[dict]:
    """
    Retrieve FD rates from the SQLite database.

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
    """
    ensure_table()
    params = []
    clauses = []
    if bank_name is not None:
        clauses.append("bank_name = ?")
        params.append(bank_name)
    if tenure_months is not None:
        clauses.append("tenure_months = ?")
        params.append(tenure_months)

    where_str = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"""
        SELECT bank_name, tenure_months, interest_rate, senior_rate,
               last_updated, source
        FROM fd_rates
        {where_str}
        ORDER BY bank_name, tenure_months;
    """
    try:
        conn = _get_connection()
        cur = conn.cursor()
        cur.execute(query, tuple(params))
        rows = [dict(row) for row in cur.fetchall()]
        conn.close()

        if rows:
            for row in rows:
                row["interest_rate"] = float(row["interest_rate"])
                if row["senior_rate"] is not None:
                    row["senior_rate"] = float(row["senior_rate"])
                if hasattr(row["last_updated"], "isoformat"):
                    row["last_updated"] = row["last_updated"].isoformat()
            return rows

    except Exception as exc:
        print(f"[fd_rates] [WARN] SQLite DB read failed: {exc}")

    # ── Static fallback ───────────────────────────────────────────────────────
    # Used when the database is unreachable (demo-day if DB connection drops, etc.).
    print("[fd_rates] [INFO] Using static FD rate fallback.")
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

"""
tools/ — Deterministic tool functions for Lakshya agents
=========================================================
All arithmetic and data-retrieval logic lives here.
Agents CALL these functions as tools — they never compute or
fetch data themselves.

Modules
-------
fd_rates            — SQLite-backed FD rate store; flat table (one row per
                      bank/tenure, upserted in-place on each weekly refresh).
                      Includes static fallback for offline resilience.
static_data         — PPF/EPF rates (static government tables)
cache               — local JSON cache for demo-day protection
tax_engine          — Deterministic Indian income-tax rules for all recommended
                      instruments (Finance Act 2024 & 2026). Provides per-instrument
                      tax_info dicts and post-tax return estimates.
"""

from .fd_rates import get_fd_rates, upsert_fd_rates
from .static_data import get_ppf_rate, get_epf_rate, get_sgb_details
from .cache import get_cached, set_cached, clear_cache
from .tax_engine import get_tax_info, annotate_instruments_with_tax, compute_post_tax_return

__all__ = [
    # FD rate DB store (direct access)
    "get_fd_rates",            # read from SQLite fd_rates table
    "upsert_fd_rates",         # write / refresh rates (weekly update)
    # Static government rate tables
    "get_ppf_rate",
    "get_epf_rate",
    "get_sgb_details",
    # Tax engine — Budget 2024 & 2026 capital gains rules
    "get_tax_info",
    "annotate_instruments_with_tax",
    "compute_post_tax_return",
    # Cache utilities
    "get_cached",
    "set_cached",
    "clear_cache",
]


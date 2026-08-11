"""
static_data.py — Static government rate tables for Lakshya
============================================================
PPF, EPF, and SGB data changes at most quarterly. Rather than hitting
an API for every request, these are maintained as static tables that
should be manually updated when RBI/EPFO announces rate changes.

Last updated: August 2025
Sources:
  - PPF: https://rbi.org.in (Small Savings Scheme rates)
  - EPF: https://epfindia.gov.in (EPFO circulars)
  - SGB: https://rbi.org.in (RBI SGB issue schedule)
"""

from __future__ import annotations

from datetime import date
from typing import TypedDict


# ─────────────────────────────────────────────────────────────────────────────
# PPF (Public Provident Fund)
# ─────────────────────────────────────────────────────────────────────────────

_PPF = {
    "rate_pct": 7.1,                    # current annual interest rate
    "min_annual_deposit": 500,          # ₹500 minimum
    "max_annual_deposit": 150000,       # ₹1.5 lakh limit (Section 80C)
    "lock_in_years": 15,                # minimum tenure
    "tax_status": "EEE",                # Exempt-Exempt-Exempt
    "section_80c_eligible": True,
    "last_updated": "2024-04-01",
    "source": "RBI Small Savings Scheme notification Q1 FY2024-25",
}


def get_ppf_rate() -> dict:
    """
    Return current PPF details.

    Returns
    -------
    dict with keys: rate_pct, min_annual_deposit, max_annual_deposit,
    lock_in_years, tax_status, section_80c_eligible, last_updated
    """
    return dict(_PPF)


# ─────────────────────────────────────────────────────────────────────────────
# EPF (Employees' Provident Fund)
# ─────────────────────────────────────────────────────────────────────────────

_EPF = {
    "rate_pct": 8.25,                   # FY2023-24 declared rate
    "employee_contribution_pct": 12.0,  # % of basic + DA
    "employer_contribution_pct": 12.0,  # split: 8.33% EPS + 3.67% EPF
    "tax_status": "EEE",                # EEE up to ₹2.5L annual contribution
    "taxable_above_annual": 250000,     # interest taxable on contributions > ₹2.5L
    "section_80c_eligible": True,
    "last_updated": "2024-06-01",
    "source": "EPFO circular — FY2023-24 interest declaration",
}


def get_epf_rate() -> dict:
    """
    Return current EPF details.

    Returns
    -------
    dict with keys: rate_pct, employee_contribution_pct,
    employer_contribution_pct, tax_status, taxable_above_annual,
    section_80c_eligible, last_updated
    """
    return dict(_EPF)


# ─────────────────────────────────────────────────────────────────────────────
# SGB (Sovereign Gold Bonds)
# ─────────────────────────────────────────────────────────────────────────────

class SGBIssue(TypedDict):
    series: str
    subscription_open: str   # YYYY-MM-DD
    subscription_close: str  # YYYY-MM-DD
    issue_date: str          # YYYY-MM-DD
    issue_price_per_gram: float  # ₹
    interest_rate_pct: float     # semi-annual coupon
    maturity_years: int
    early_exit_after_years: int
    capital_gains_tax_on_maturity: str
    max_grams_individual: int
    max_grams_huf: int


_SGB_DETAILS = {
    "interest_rate_pct": 2.5,               # semi-annual coupon, fixed
    "maturity_years": 8,
    "early_exit_after_years": 5,            # tradeable on exchange from yr 5
    "capital_gains_tax_on_maturity": "Exempt — RBI notification F.No.4(7)-W&M/2015",
    "ltcg_if_sold_before_maturity": "20% with indexation (or 10% without)",
    "max_grams_individual": 4000,           # per fiscal year
    "max_grams_huf": 4000,
    "denomination": "1 gram of gold per unit",
    "interest_taxable": True,               # coupon income is taxable as income
    "last_updated": "2024-12-01",
    "source": "RBI SGB Scheme 2023-24",
    # Latest available issue — update when RBI announces new tranches
    "latest_issue": {
        "series": "SGB 2023-24 Series IV",
        "subscription_open": "2024-02-12",
        "subscription_close": "2024-02-16",
        "issue_date": "2024-02-21",
        "issue_price_per_gram": 6263.0,
    },
}


def get_sgb_details() -> dict:
    """
    Return current SGB scheme details including latest issue info.

    Returns
    -------
    dict with SGB parameters and latest_issue sub-dict.

    Note: SGB tranches are issued infrequently. Update `latest_issue`
    manually when RBI announces a new subscription window.
    """
    return dict(_SGB_DETAILS)


# ─────────────────────────────────────────────────────────────────────────────
# NPS (National Pension System) — auto-choice equity allocation by age
# ─────────────────────────────────────────────────────────────────────────────

_NPS_AUTO_CHOICE_EQUITY = [
    {"age_max": 35, "equity_pct": 50},
    {"age_max": 44, "equity_pct": 40},
    {"age_max": 54, "equity_pct": 30},
    {"age_max": 999, "equity_pct": 20},  # age 55+
]


def get_nps_auto_equity_pct(age: int) -> float:
    """Return the NPS auto-choice equity allocation % for the given age."""
    for band in _NPS_AUTO_CHOICE_EQUITY:
        if age <= band["age_max"]:
            return float(band["equity_pct"])
    return 20.0


# ─────────────────────────────────────────────────────────────────────────────
# Section 80C annual limit
# ─────────────────────────────────────────────────────────────────────────────

SECTION_80C_LIMIT: int = 150000   # ₹1.5 lakh per financial year
SECTION_80CCD_ADDITIONAL: int = 50000  # ₹50k additional NPS (80CCD(1B))

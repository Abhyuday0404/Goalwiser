"""
backend/tools/tax_engine.py
===========================
Deterministic income-tax rules for all investment instruments recommended
by GoalWiser — derived from the Indian Finance Act (Budget 2024 & 2026).

Effective dates:
  - Capital gains rate rationalization: July 23, 2024 onwards.
  - SGB maturity exemption restricted to original subscribers: April 1, 2026.

This module is pure Python: no LLM, no external calls, no randomness.
Every function returns a structured dict that gets attached to each
instrument dict as a `tax_info` key inside the instrument_recommendation_node.

Key References:
  Section 111A  — STCG on equity/REIT listed units (20%)
  Section 112A  — LTCG on equity (12.5% above ₹1.25L exemption)
  Section 50AA  — Debt MF gains (slab rate, regardless of holding period)
  Section 112   — LTCG on gold/non-equity assets (12.5%, no indexation)
  Section 10(38)/47(viic) — SGB maturity exemption for original subscribers
  Section 194LBA — TDS on REIT distributions (10%, no threshold)
  Section 80C   — ₹1.5L deduction (ELSS, PPF, EPF, NPS employee contribution)
  Section 80CCD(1B) — Extra ₹50k NPS deduction
  Section 10(12A) — NPS 60% lump sum tax-free at 60
"""

from __future__ import annotations
from typing import Literal

# ──────────────────────────────────────────────────────────────────────────────
# Type alias
# ──────────────────────────────────────────────────────────────────────────────

AssetClass = Literal["equity", "debt", "gold_etf", "sgb", "reit", "fd", "ppf", "epf", "nps"]

# ──────────────────────────────────────────────────────────────────────────────
# Per-instrument tax rule tables (static, deterministic)
# ──────────────────────────────────────────────────────────────────────────────

_TAX_RULES: dict[AssetClass, dict] = {

    # ── EQUITY Mutual Funds (Large Cap, Flexi Cap, Mid Cap, Thematic) ──────────
    "equity": {
        "instrument_class": "Equity Mutual Fund",
        "applicable_section": "Section 111A (STCG) / Section 112A (LTCG)",
        "ltcg_holding_months": 12,
        "stcg_rate_pct": 20.0,
        "stcg_description": "Gains on units sold within 12 months — taxed at flat 20% (Sec 111A).",
        "ltcg_rate_pct": 12.5,
        "ltcg_description": (
            "Gains on units sold after 12 months — taxed at flat 12.5% (Sec 112A). "
            "First ₹1,25,000 of aggregate LTCG across all equity assets is exempt per financial year."
        ),
        "ltcg_exemption_per_year_inr": 125_000,
        "dividend_tax": "Added to total income; taxed at investor's marginal slab rate (IDCW option).",
        "stt_applicable": True,
        "stt_note": "Securities Transaction Tax (STT) at 0.001% on redemption is auto-deducted by the fund house.",
        "indexation_benefit": False,
        "80c_eligible": False,
        "tax_efficiency_rating": "High",
        "tax_efficiency_note": (
            "Growth option is most tax-efficient: no annual tax event, gains taxed only at redemption. "
            "SIP instalments each have an independent 12-month holding clock."
        ),
        "effective_from": "2024-07-23",
        "budget_reference": "Finance Act 2024 — Union Budget July 2024",
    },

    # ── DEBT Mutual Funds (Corporate Bond, Banking & PSU, Liquid, Low Duration) ─
    "debt": {
        "instrument_class": "Debt Mutual Fund",
        "applicable_section": "Section 50AA (Specified Mutual Fund)",
        "ltcg_holding_months": None,   # No LTCG benefit — all gains taxed at slab
        "stcg_rate_pct": None,
        "stcg_description": (
            "No separate STCG category. For units purchased on or after April 1, 2023, "
            "ALL capital gains (irrespective of holding period) are classified under Sec 50AA "
            "and added to total income — taxed at the investor's applicable income tax slab rate."
        ),
        "ltcg_rate_pct": None,
        "ltcg_description": (
            "No LTCG benefit. All gains taxed at investor's marginal slab rate (0%–30% + cess). "
            "Indexation benefit removed effective April 1, 2023."
        ),
        "ltcg_exemption_per_year_inr": 0,
        "dividend_tax": "IDCW distributions added to total income; taxed at investor's slab rate.",
        "stt_applicable": False,
        "indexation_benefit": False,
        "80c_eligible": False,
        "tax_efficiency_rating": "Low",
        "tax_efficiency_note": (
            "Least tax-efficient among market instruments — especially for investors in the 30% slab. "
            "Consider PPF or tax-free bonds as alternatives for long-term debt allocation. "
            "FDs offer similar tax treatment but with guaranteed returns."
        ),
        "effective_from": "2023-04-01",
        "budget_reference": "Finance Act 2023 — Sec 50AA, confirmed in Budget 2024",
    },

    # ── GOLD ETF / Gold Savings Fund ───────────────────────────────────────────
    "gold_etf": {
        "instrument_class": "Gold ETF / Gold Savings Fund",
        "applicable_section": "Section 112 (LTCG) / Slab Rate (STCG)",
        "ltcg_holding_months": 24,
        "stcg_rate_pct": None,   # Slab rate
        "stcg_description": (
            "Gains on units held ≤ 24 months — added to total income and taxed at "
            "the investor's applicable income tax slab rate."
        ),
        "ltcg_rate_pct": 12.5,
        "ltcg_description": (
            "Gains on units held > 24 months — taxed at flat 12.5% (Sec 112). "
            "No indexation benefit (removed in Budget 2024). No annual exemption threshold."
        ),
        "ltcg_exemption_per_year_inr": 0,
        "dividend_tax": "Not applicable — Gold ETFs do not distribute dividends.",
        "stt_applicable": True,
        "stt_note": "STT applicable on Gold ETF redemption through exchange.",
        "indexation_benefit": False,
        "80c_eligible": False,
        "tax_efficiency_rating": "Medium",
        "tax_efficiency_note": (
            "More tax-efficient than debt funds for holdings beyond 24 months (12.5% flat vs slab rate). "
            "Less tax-efficient than SGB at maturity (which is fully exempt for original subscribers)."
        ),
        "effective_from": "2024-07-23",
        "budget_reference": "Finance Act 2024 — Union Budget July 2024",
    },

    # ── Sovereign Gold Bonds (SGB) ─────────────────────────────────────────────
    "sgb": {
        "instrument_class": "Sovereign Gold Bond (SGB)",
        "applicable_section": "Section 47(viic) (Maturity Exemption) / Sec 112 (Secondary Sale)",
        "ltcg_holding_months": 12,  # for secondary market sale
        "stcg_rate_pct": None,   # Slab rate (secondary sale ≤ 12 months)
        "stcg_description": (
            "If sold on NSE/BSE within 12 months of purchase — gains taxed at "
            "investor's income slab rate."
        ),
        "ltcg_rate_pct": 12.5,
        "ltcg_description": (
            "If sold on NSE/BSE after 12 months (secondary market) — taxed at 12.5% flat. "
            "No indexation benefit."
        ),
        "maturity_exemption": {
            "original_subscriber": True,
            "description": (
                "FULLY TAX-EXEMPT at 8-year RBI maturity for original subscribers "
                "(purchased directly at issue via RBI/Banks). Sec 47(viic)."
            ),
            "secondary_buyer_exempt": False,
            "secondary_buyer_note": (
                "Secondary market buyers (purchased on NSE/BSE) are NOT eligible for "
                "maturity exemption — gains are taxed at 12.5% LTCG at redemption. "
                "(Rule effective April 1, 2026 per Finance Act 2026)."
            ),
        },
        "interest_tax": (
            "2.5% semi-annual interest coupon is fully taxable at the investor's income slab rate. "
            "No TDS is deducted by RBI on SGB interest."
        ),
        "ltcg_exemption_per_year_inr": 0,
        "stt_applicable": False,
        "indexation_benefit": False,
        "80c_eligible": False,
        "tax_efficiency_rating": "Very High",
        "tax_efficiency_note": (
            "Best gold tax treatment: 100% capital gains exempt at RBI maturity for original subscribers. "
            "Ideal for 8+ year horizons. Buy only at direct RBI issue (not secondary market) "
            "to preserve tax exemption under Sec 47(viic)."
        ),
        "effective_from": "2026-04-01",
        "budget_reference": "Finance Act 2026 — Budget 2026 (restricted exemption to original subscribers)",
    },

    # ── REITs (Embassy, Nexus, Mindspace) ─────────────────────────────────────
    "reit": {
        "instrument_class": "Real Estate Investment Trust (REIT)",
        "applicable_section": "Sec 111A (STCG) / Sec 112A (LTCG) / Sec 194LBA (TDS on distributions)",
        "ltcg_holding_months": 12,
        "stcg_rate_pct": 20.0,
        "stcg_description": (
            "REIT units sold within 12 months — taxed at 20% flat (Sec 111A). "
            "Budget 2024 reduced qualifying LTCG holding period from 36 months to 12 months."
        ),
        "ltcg_rate_pct": 12.5,
        "ltcg_description": "REIT units sold after 12 months — taxed at 12.5% flat. No indexation.",
        "distribution_tax": {
            "interest_and_rental": "Taxed at investor's income slab rate.",
            "dividend": (
                "If SPV opted concessional Sec 115BAA regime: taxable at slab rate. "
                "If SPV did NOT opt in: exempt in investor's hands."
            ),
            "return_of_capital": (
                "Not taxed as income. Reduces the unit's cost of acquisition. "
                "Excess over total purchase price taxed as 'Income from Other Sources' (Sec 56(2)(xii))."
            ),
            "tds_rate_pct": 10.0,
            "tds_section": "Section 194LBA",
            "tds_threshold": "No minimum — TDS applies to all taxable distribution components.",
        },
        "ltcg_exemption_per_year_inr": 0,
        "stt_applicable": True,
        "indexation_benefit": False,
        "80c_eligible": False,
        "tax_efficiency_rating": "Medium",
        "tax_efficiency_note": (
            "Quarterly distributions have component-level taxation (complex). "
            "Capital gains tax is same as equity after 12 months (12.5%). "
            "TDS deducted upfront on distributions — claim refund via ITR if over-deducted."
        ),
        "effective_from": "2024-07-23",
        "budget_reference": "Finance Act 2024 — Budget 2024 (LTCG period reduced to 12 months)",
    },

    # ── Bank Fixed Deposits / Corporate FDs ───────────────────────────────────
    "fd": {
        "instrument_class": "Bank Fixed Deposit / Corporate FD",
        "applicable_section": "Section 194A (TDS on interest)",
        "ltcg_holding_months": None,
        "stcg_rate_pct": None,
        "stcg_description": "No capital gains concept — FD interest is taxed as 'Income from Other Sources'.",
        "ltcg_rate_pct": None,
        "ltcg_description": "Not applicable. All interest income added to total income at slab rate.",
        "interest_tax": (
            "Interest accrued each year is taxed at the investor's applicable income tax slab rate, "
            "regardless of whether the FD is pre-maturity or not."
        ),
        "tds": {
            "rate_pct": 10.0,
            "section": "Section 194A",
            "threshold_general_inr": 40_000,     # ₹40k per year per bank
            "threshold_senior_citizen_inr": 50_000,
            "note": (
                "TDS is deducted at 10% when annual interest from a single bank exceeds ₹40,000 "
                "(₹50,000 for senior citizens aged 60+). Submit Form 15G/15H if income is below "
                "taxable limit to prevent TDS deduction."
            ),
        },
        "ltcg_exemption_per_year_inr": 0,
        "stt_applicable": False,
        "indexation_benefit": False,
        "80c_eligible": True,
        "80c_note": "5-year tax-saving FDs qualify for Sec 80C deduction up to ₹1.5L (with 5-year lock-in).",
        "tax_efficiency_rating": "Low",
        "tax_efficiency_note": (
            "Same tax treatment as debt mutual funds (slab rate on all income) "
            "but with guaranteed returns. Suitable for capital preservation, not wealth creation. "
            "Prefer 5-year tax-saving FD variant if within 80C limit."
        ),
        "effective_from": "Perpetual",
        "budget_reference": "Income Tax Act 1961 — Section 194A (unchanged)",
    },

    # ── PPF (Public Provident Fund) ────────────────────────────────────────────
    "ppf": {
        "instrument_class": "Public Provident Fund (PPF)",
        "applicable_section": "Section 80C (Investment) / Section 10(11) (Interest & Maturity Exempt)",
        "ltcg_holding_months": None,
        "stcg_rate_pct": None,
        "ltcg_rate_pct": 0.0,
        "tax_status": "EEE — Exempt-Exempt-Exempt",
        "description": (
            "1. Investment deductible under Sec 80C up to ₹1,50,000 per year. "
            "2. Annual interest (currently 7.1% p.a.) is 100% tax-free (Sec 10(11)). "
            "3. Maturity proceeds (after 15 years) are 100% tax-free."
        ),
        "ltcg_exemption_per_year_inr": None,  # Fully exempt — no threshold
        "80c_eligible": True,
        "80c_limit_inr": 150_000,
        "stt_applicable": False,
        "indexation_benefit": False,
        "tax_efficiency_rating": "Very High",
        "tax_efficiency_note": (
            "Best fixed-income tax efficiency. All three stages (invest, earn, withdraw) are tax-free. "
            "Max ₹1.5L/year deposit cap limits absolute impact for high-surplus clients."
        ),
        "effective_from": "Perpetual",
        "budget_reference": "Income Tax Act 1961 — Sec 80C, Sec 10(11)",
    },

    # ── EPF / VPF (Employee & Voluntary Provident Fund) ───────────────────────
    "epf": {
        "instrument_class": "EPF / VPF (Employee / Voluntary Provident Fund)",
        "applicable_section": "Section 80C (Employee contribution) / Section 10(12) (Maturity)",
        "ltcg_holding_months": None,
        "stcg_rate_pct": None,
        "ltcg_rate_pct": 0.0,
        "tax_status": "EEE — with a partial caveat on high contributions",
        "description": (
            "1. Employee contribution deductible under Sec 80C (shared ₹1.5L cap). "
            "2. Maturity proceeds after minimum 5 years of continuous service — 100% tax-free (Sec 10(12)). "
            "3. Interest on employee contributions > ₹2,50,000 per year (₹5,00,000 if no employer contribution) "
            "   is taxed at the investor's income slab rate (Budget 2021 change, operative from FY2021-22)."
        ),
        "taxable_above_annual_contribution_inr": 250_000,
        "ltcg_exemption_per_year_inr": None,
        "80c_eligible": True,
        "80c_limit_inr": 150_000,
        "stt_applicable": False,
        "indexation_benefit": False,
        "tax_efficiency_rating": "High",
        "tax_efficiency_note": (
            "Highly tax-efficient for standard contribution levels (< ₹2.5L/year). "
            "High earners contributing > ₹2.5L/year should note that excess interest is taxable."
        ),
        "effective_from": "2021-04-01",
        "budget_reference": "Finance Act 2021 — Budget 2021 (proviso to Sec 10(11) and 10(12))",
    },

    # ── NPS (National Pension System) ──────────────────────────────────────────
    "nps": {
        "instrument_class": "National Pension System (NPS)",
        "applicable_section": "Sec 80CCD(1) + 80CCD(1B) (Investment) / Sec 10(12A) & 10(12B) (Withdrawal)",
        "ltcg_holding_months": None,
        "stcg_rate_pct": None,
        "ltcg_rate_pct": 0.0,
        "tax_status": "EET — Exempt (invest), Exempt (accumulation), Taxable (annuity pension)",
        "description": (
            "1. Employee contribution: Deductible under Sec 80CCD(1) within ₹1.5L Sec 80C limit. "
            "2. Additional ₹50,000 deduction under Sec 80CCD(1B) — OVER AND ABOVE the 80C limit. "
            "3. Employer contribution: Deductible under Sec 80CCD(2) — up to 10% of basic salary (not capped by 80C). "
            "4. Corpus accumulation phase: No annual tax event. "
            "5. At age 60: 60% lump sum withdrawal is 100% TAX-FREE (Sec 10(12A)). "
            "6. Remaining 40% must be used to purchase a life annuity (PFRDA mandate) — annuity pension is taxed at slab. "
            "7. Partial withdrawal (Sec 10(12B)): Up to 25% of own contributions allowed for critical needs "
            "   (education, marriage, medical, home purchase) — TAX-FREE."
        ),
        "deductions": {
            "80ccd_1_within_80c_limit_inr": 150_000,
            "80ccd_1b_additional_inr": 50_000,
            "80ccd_2_employer_pct_of_basic": 10,
        },
        "ltcg_exemption_per_year_inr": None,
        "80c_eligible": True,
        "stt_applicable": False,
        "indexation_benefit": False,
        "tax_efficiency_rating": "High",
        "tax_efficiency_note": (
            "Very tax-efficient for accumulation. The ₹50,000 extra 80CCD(1B) deduction is a unique advantage "
            "over all other instruments. The 60% tax-free lump sum at 60 is the single largest tax-free "
            "withdrawal allowed in the Indian tax system. Annuity income is the only taxable component."
        ),
        "effective_from": "Perpetual (amended 2015)",
        "budget_reference": "PFRDA Act 2013 / Finance Act 2015 — Sec 80CCD, 10(12A), 10(12B)",
    },
}


# ──────────────────────────────────────────────────────────────────────────────
# Mapping from pipeline instrument names → asset class key
# ──────────────────────────────────────────────────────────────────────────────

_INSTRUMENT_NAME_TO_CLASS: dict[str, AssetClass] = {
    # Equity
    "nifty 50 index fund": "equity",
    "flexi cap equity fund": "equity",
    "flexi cap / large & mid cap fund": "equity",
    "mid cap / thematic opportunity fund": "equity",
    "large & mid cap fund": "equity",
    # Debt
    "corporate bond / banking & psu fund": "debt",
    "low duration / liquid fund": "debt",
    "banking & psu fund": "debt",
    "high yield bank fixed deposit / target maturity fund": "fd",
    "target maturity fund": "debt",
    # Gold
    "sovereign gold bonds (sgb)": "sgb",
    "gold etf / gold savings fund": "gold_etf",
    # REIT
    "public indian reits (embassy / nexus / mindspace)": "reit",
}


def _resolve_class(instrument_name: str) -> AssetClass:
    """
    Resolve an instrument name (case-insensitive, stripped) to its tax asset class.
    Falls back to 'equity' if unrecognized — add new mappings above as instruments expand.
    """
    key = instrument_name.strip().lower()
    return _INSTRUMENT_NAME_TO_CLASS.get(key, "equity")


# ──────────────────────────────────────────────────────────────────────────────
# Public API
# ──────────────────────────────────────────────────────────────────────────────

def get_tax_info(instrument_name: str, asset_class_override: AssetClass | None = None) -> dict:
    """
    Return a structured tax information dict for the given instrument.

    Parameters
    ----------
    instrument_name : str
        The instrument name as returned by the instrument_recommendation_node
        (e.g., "Nifty 50 Index Fund", "Sovereign Gold Bonds (SGB)").
    asset_class_override : AssetClass | None
        If provided, skips name resolution and uses this class directly.
        Useful for instruments added in the future that aren't yet in the name map.

    Returns
    -------
    dict
        A complete tax profile dict from _TAX_RULES for the matched asset class.
        Always includes the matched `asset_class` key for traceability.
    """
    resolved = asset_class_override or _resolve_class(instrument_name)
    tax_info = dict(_TAX_RULES.get(resolved, _TAX_RULES["equity"]))
    tax_info["asset_class"] = resolved
    return tax_info


def annotate_instruments_with_tax(instruments: list[dict], asset_class_override: AssetClass | None = None) -> list[dict]:
    """
    Attach `tax_info` to every instrument dict in a list.

    Parameters
    ----------
    instruments : list[dict]
        Each dict must have at minimum a "name" key (the instrument display name).
    asset_class_override : AssetClass | None
        If given, all instruments in the list get the same tax class (e.g., all equity).
        Useful for category-level annotation where we already know the class.

    Returns
    -------
    list[dict]
        Same list with a `tax_info` key added to each instrument dict.
        Original dicts are NOT mutated — new dicts are returned.
    """
    annotated = []
    for inst in instruments:
        new_inst = dict(inst)
        new_inst["tax_info"] = get_tax_info(
            inst.get("name", ""),
            asset_class_override=asset_class_override,
        )
        annotated.append(new_inst)
    return annotated


def compute_post_tax_return(
    pre_tax_return_pct: float,
    asset_class: AssetClass,
    income_tax_slab_pct: float = 30.0,
    holding_years: float = 5.0,
) -> dict:
    """
    Estimate the post-tax effective return for a given instrument.

    Uses simplified but realistic logic:
      - Equity / REIT > 1yr: 12.5% LTCG on entire gain
      - Equity / REIT ≤ 1yr: 20% STCG
      - Debt / FD: full slab rate on entire gain each year
      - Gold ETF > 2yr: 12.5% LTCG; ≤ 2yr: slab rate
      - SGB: 100% exempt (original subscriber, 8-yr maturity assumed)
      - PPF / EPF: 100% exempt
      - NPS: 0% on 60% lump sum; annuity at slab (modelled as 40% taxable)

    Parameters
    ----------
    pre_tax_return_pct : float
        Gross expected annual return (e.g., 12.0 for 12%).
    asset_class : AssetClass
        The resolved asset class key.
    income_tax_slab_pct : float
        Investor's marginal income tax rate in percent (default 30%).
    holding_years : float
        Expected holding period in years (used to determine STCG vs LTCG).

    Returns
    -------
    dict
        {
          "pre_tax_return_pct": float,
          "tax_rate_applied_pct": float,
          "post_tax_return_pct": float,
          "basis": str — explanation of how the tax rate was determined
        }
    """
    slab = income_tax_slab_pct / 100.0
    r = pre_tax_return_pct

    if asset_class == "equity":
        if holding_years >= 1.0:
            tax_rate = 0.125
            basis = "LTCG 12.5% (Sec 112A) — holding > 12 months"
        else:
            tax_rate = 0.20
            basis = "STCG 20% (Sec 111A) — holding ≤ 12 months"

    elif asset_class in ("debt", "fd"):
        tax_rate = slab
        basis = f"Slab rate {income_tax_slab_pct:.0f}% (Sec 50AA / 194A) — all gains at slab"

    elif asset_class == "gold_etf":
        if holding_years >= 2.0:
            tax_rate = 0.125
            basis = "LTCG 12.5% (Sec 112) — holding > 24 months"
        else:
            tax_rate = slab
            basis = f"Slab rate {income_tax_slab_pct:.0f}% — holding ≤ 24 months"

    elif asset_class == "sgb":
        tax_rate = 0.0
        basis = "100% exempt at RBI maturity (Sec 47(viic)) for original subscribers"

    elif asset_class == "reit":
        if holding_years >= 1.0:
            tax_rate = 0.125
            basis = "LTCG 12.5% — REIT units held > 12 months (Budget 2024)"
        else:
            tax_rate = 0.20
            basis = "STCG 20% (Sec 111A) — REIT units held ≤ 12 months"

    elif asset_class == "ppf":
        tax_rate = 0.0
        basis = "100% exempt — EEE status (Sec 10(11))"

    elif asset_class == "epf":
        tax_rate = 0.0
        basis = "100% exempt on maturity after 5yr service (Sec 10(12))"

    elif asset_class == "nps":
        # Model: 60% is tax-free, 40% annuity is taxed. Effective blended rate:
        effective_tax_on_corpus = 0.40 * slab
        tax_rate = effective_tax_on_corpus
        basis = (
            f"Blended: 60% lump sum tax-free (Sec 10(12A)) + "
            f"40% annuity at slab {income_tax_slab_pct:.0f}% "
            f"→ effective rate {effective_tax_on_corpus*100:.1f}%"
        )

    else:
        tax_rate = 0.125
        basis = "Default LTCG 12.5% applied (unrecognized class)"

    post_tax = round(r * (1 - tax_rate), 4)

    return {
        "pre_tax_return_pct": round(r, 4),
        "tax_rate_applied_pct": round(tax_rate * 100, 4),
        "post_tax_return_pct": round(post_tax, 4),
        "basis": basis,
    }

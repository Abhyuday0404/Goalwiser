import asyncio
import os
import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import backend.database as db
from backend.database import User
from backend.auth import hash_password, verify_password
from sqlalchemy import select

import json

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
if not ADMIN_EMAIL or len(ADMIN_PASSWORD) < 12:
    raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env first.")
ADMIN_FULL_NAME = "GoalWiser Administrator"

SAMPLE_ADMIN_REPORT = {
    "feasible": True,
    "risk_profile": "Moderate",
    "risk_score": 3.25,
    "goal_contribution_monthly": 45000.0,
    "inflated_target": 12500000.0,
    "required_nominal_return": 0.115,
    "expected_portfolio_return": 0.122,
    "equity_pct": 60.0,
    "debt_pct": 30.0,
    "gold_pct": 6.0,
    "reit_pct": 4.0,
    "equity_instruments": [
        {"name": "Nifty 50 Index Fund (Direct Growth)", "type": "Large Cap Index", "monthly_amount": 16000.0},
        {"name": "Parag Parikh Flexi Cap Fund", "type": "Flexi Cap Equity", "monthly_amount": 7000.0},
        {"name": "Mirae Asset Midcap Fund", "type": "Mid Cap Equity", "monthly_amount": 4000.0}
    ],
    "debt_instruments": [
        {"name": "HDFC Corporate Bond Fund (Direct)", "type": "Short-Medium Duration Debt", "monthly_amount": 9000.0},
        {"name": "Voluntary Provident Fund / Banking & PSU Debt", "type": "Sovereign/AAA Debt", "monthly_amount": 4500.0}
    ],
    "gold_instruments": [
        {"name": "Sovereign Gold Bonds (SGB) / Nippon India Gold ETF", "type": "Digital Gold / SGB", "monthly_amount": 2700.0}
    ],
    "reit_instruments": [
        {"name": "Embassy Office Parks REIT", "type": "Commercial Real Estate Yield", "monthly_amount": 1800.0}
    ],
    "life_cover_adequate": True,
    "health_cover_adequate": True,
    "coverage_gap_notes": "Existing term life insurance (₹1.50 Cr) and health floater (₹15 Lakhs) fully protect your family against catastrophic liability.",
    "alternatives": [
        {"strategy": "Increase Monthly Savings by 10%", "impact": "Reaches target wealth 1.8 years earlier"},
        {"strategy": "Step-up SIP by 7% Annually", "impact": "Builds an additional ₹34 Lakhs retirement cushion"}
    ],
    "emergency_fund_status": "adequate",
    "retirement_cushion_strength": "strong",
    "yearly_cashflow_schedule": [
        {"year": 2026, "inflow": 540000, "portfolio_value": 578000},
        {"year": 2027, "inflow": 577800, "portfolio_value": 1285000},
        {"year": 2028, "inflow": 618246, "portfolio_value": 2132000},
        {"year": 2029, "inflow": 661523, "portfolio_value": 3140000},
        {"year": 2030, "inflow": 707830, "portfolio_value": 4335000},
        {"year": 2031, "inflow": 757378, "portfolio_value": 5745000},
        {"year": 2032, "inflow": 810394, "portfolio_value": 7402000},
        {"year": 2033, "inflow": 867122, "portfolio_value": 9342000},
        {"year": 2034, "inflow": 927821, "portfolio_value": 11608000},
        {"year": 2035, "inflow": 992768, "portfolio_value": 14250000}
    ],
    "final_report": """# Strategic Wealth & Goal Achievement Blueprint

## Executive Summary
Based on your multi-factor financial profile, your long-term goal of **₹1.25 Crore** is fully **FEASIBLE** within the specified horizon. With a **Moderate Risk Profile (Score: 3.25/5.0)** and disciplined monthly execution of **₹45,000**, your portfolio is designed to deliver an expected nominal return of **12.2% CAGR**.

---

## 1. Optimized Asset Allocation
| Asset Class | Allocation % | Monthly Investment | Vehicle Recommendation |
| :--- | :--- | :--- | :--- |
| **Large & Midcap Equity** | 60.0% | ₹27,000 | Low-cost Nifty 50 Index & Flexi Cap Funds |
| **Fixed Income & Debt** | 30.0% | ₹13,500 | Corporate Bond Direct Funds & VPF |
| **Sovereign Gold / ETFs** | 6.0% | ₹2,700 | Gold BeES / Sovereign Gold Bonds |
| **Real Estate Yield (REITs)**| 4.0% | ₹1,800 | Embassy & Brookfield Commercial REITs |
| **Total Monthly Plan** | **100.0%** | **₹45,000** | **Automated Monthly SIP via BSE/NSE** |

---

## 2. Risk Mitigation & Protection
> **Safety Verdict:** Your contingency reserves and insurance coverage meet SEBI & RBI institutional fiduciary standards.
- **Emergency Reserve:** 6 Months of mandatory expenses safely held in liquid funds.
- **Life Protection:** Adequate (₹1.50 Cr Pure Term Cover).
- **Health Protection:** Adequate (₹15.00 Lakhs Family Super-Topup Floater).

---

## 3. Milestones & Action Items
1. **Activate Automated SIPs:** Schedule auto-debit on the 5th of each month for the core equity and debt funds.
2. **Annual Step-up:** Step up your monthly SIP by 7% per annum in sync with salary appraisals.
3. **Rebalancing Cadence:** Rebalance asset allocation weights semi-annually if equity diverges by more than 5%."""
}


async def create_or_reset_admin():
    print("1. Initializing database schema...")
    await db.init_db()
    print("[OK] Database tables ready.")

    async with db.AsyncSessionLocal() as session:
        stmt = select(User).where(User.email == ADMIN_EMAIL.lower())
        result = await session.execute(stmt)
        admin_user = result.scalar_one_or_none()

        if admin_user:
            print(f"\nAdmin account already exists with ID: {admin_user.id}.")
            admin_user.hashed_password = hash_password(ADMIN_PASSWORD)
            admin_user.full_name = ADMIN_FULL_NAME
            admin_user.is_active = True
            admin_user.latest_report = json.dumps(SAMPLE_ADMIN_REPORT)
            await session.commit()
            print("[OK] Admin password and sample report updated/confirmed.")
        else:
            new_admin = User(
                email=ADMIN_EMAIL.lower(),
                full_name=ADMIN_FULL_NAME,
                hashed_password=hash_password(ADMIN_PASSWORD),
                is_active=True,
                latest_report=json.dumps(SAMPLE_ADMIN_REPORT)
            )
            session.add(new_admin)
            await session.commit()
            await session.refresh(new_admin)
            admin_user = new_admin
            print(f"\n[OK] Admin account successfully created with ID: {admin_user.id}.")

        # Verify password check
        assert verify_password(ADMIN_PASSWORD, admin_user.hashed_password) is True

    print("\n" + "="*60)
    print(" GOALWISER ADMIN ACCOUNT")
    print("="*60)
    print(f" Email / ID : {ADMIN_EMAIL}")
    print(f" Role / Name: {ADMIN_FULL_NAME}")
    print("="*60 + "\n")


if __name__ == "__main__":
    asyncio.run(create_or_reset_admin())


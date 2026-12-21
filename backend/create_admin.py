import asyncio
import os
import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import backend.database as db
from backend.tools.amc_data import POPULAR_AMCS, amc_report_section
from backend.database import User
from backend.auth import hash_password, verify_password
from sqlalchemy import select

import json

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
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
    "debt_pct": 34.0,
    "gold_pct": 6.0,
    "reit_pct": 0.0,
    "popular_amcs": POPULAR_AMCS,
    "equity_instruments": [
        {"name": "Large Cap Index Fund", "type": "Equity Fund", "monthly_amount": 16000.0},
        {"name": "Flexi Cap Equity Fund", "type": "Equity Fund", "monthly_amount": 7000.0},
        {"name": "Mid Cap Equity Fund", "type": "Equity Fund", "monthly_amount": 4000.0}
    ],
    "debt_instruments": [
        {"name": "Corporate Bond Fund", "type": "Debt Fund", "monthly_amount": 10800.0},
        {"name": "Target Maturity Fund", "type": "Debt Fund", "monthly_amount": 4500.0}
    ],
    "gold_instruments": [
        {"name": "Gold Savings Fund", "type": "Gold Fund", "monthly_amount": 2700.0}
    ],
    "reit_instruments": [],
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
    "final_report": """# Sample Goal Plan

## Summary
This sample shows a goal of **₹1.25 Crore** with **₹45,000** set aside each month and a **Moderate** risk profile.

## Example Asset Mix
| Asset Class | Example Weight | Monthly | Fund Category |
| :--- | :--- | :--- | :--- |
| **Equity** | 60% | ₹27,000 | Large cap index, flexi cap, mid cap |
| **Debt** | 34% | ₹15,300 | Corporate bond, target maturity |
| **Gold** | 6% | ₹2,700 | Gold savings fund |
| **Total** | **100%** | **₹45,000** | |

## Good Habits
1. Keep an emergency fund before investing for long-term goals.
2. Check that life and health cover are in place.
3. Review the plan once a year.

---
> **Disclaimer:** GoalWiser is not a SEBI-registered investment adviser. Mutual fund investments are subject to market risks.""" + amc_report_section()
}


async def create_or_reset_admin():
    if not ADMIN_EMAIL or len(ADMIN_PASSWORD) < 12:
        raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env first.")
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


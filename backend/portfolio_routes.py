"""
FastAPI Routes for Mutual Fund Portfolio & Proactive Sentinel Agent.
"""

from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from pydantic import BaseModel, Field
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from backend.database import get_db, User, UserHolding, SentinelAlert, PortfolioSnapshot
from backend.auth import security, decode_access_token
from backend.sentinel import (
    evaluate_portfolio_and_run_sentinel,
    search_amfi_schemes,
    fetch_scheme_nav_details,
    parse_and_import_statement
)

router = APIRouter(prefix="/api/portfolio", tags=["Portfolio & Sentinel"])


# ── Auth Helper: Resolves authenticated user or default demo user ───────────────
async def get_or_create_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> User:
    """Return authenticated user, or the primary active user for demo/guest mode."""
    if credentials:
        try:
            payload = decode_access_token(credentials.credentials)
            if payload and "sub" in payload:
                user_id = int(payload["sub"])
                res = await db.execute(select(User).where(User.id == user_id))
                user = res.scalar_one_or_none()
                if user:
                    return user
        except Exception:
            pass

    # Fallback to first existing user or create a default demo user
    res = await db.execute(select(User).order_by(User.id.asc()).limit(1))
    demo_user = res.scalar_one_or_none()
    if not demo_user:
        demo_user = User(
            email="investor@goalwiser.in",
            password_hash="demo_hash",
            full_name="Lakshya Investor",
            is_active=True
        )
        db.add(demo_user)
        await db.commit()
        await db.refresh(demo_user)
    return demo_user


# ── Schemas ───────────────────────────────────────────────────────────────────

class AddHoldingRequest(BaseModel):
    scheme_code: str = Field(..., description="AMFI Mutual Fund Scheme Code")
    scheme_name: str = Field(..., description="Full Scheme Name")
    category: str = Field("Equity", description="Category: Equity, Debt, Gold, REIT")
    units: float = Field(..., gt=0, description="Total units held")
    avg_buy_nav: float = Field(..., gt=0, description="Average purchase NAV")


class SimulateRequest(BaseModel):
    movement_pct: float = Field(..., description="Simulated percentage move on equity (-5.0 for pullback, +5.0 for surge, 0 to reset)")


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/summary")
async def get_portfolio_summary(
    simulate_pct: float = Query(0.0, description="Optional simulated move for testing"),
    user: User = Depends(get_or_create_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns the real-time summary of user's mutual fund portfolio,
    calculated against AMFI closing NAVs, asset allocation drift, and Sentinel Agent alerts.
    """
    summary = await evaluate_portfolio_and_run_sentinel(
        user_id=user.id,
        db=db,
        simulate_pct=simulate_pct,
        force_sync_amfi=False
    )
    return summary


@router.get("/search")
async def search_schemes(
    q: str = Query(..., min_length=2, description="Search query for Indian mutual funds")
):
    """Search AMFI mutual funds with live autocomplete from api.mfapi.in."""
    results = await search_amfi_schemes(query=q)
    return results


@router.post("/holdings")
async def add_or_update_holding(
    payload: AddHoldingRequest,
    user: User = Depends(get_or_create_user),
    db: AsyncSession = Depends(get_db)
):
    """Add a new mutual fund holding to the user's portfolio."""
    # Check if holding already exists for this scheme
    q = select(UserHolding).where(
        UserHolding.user_id == user.id,
        UserHolding.scheme_code == payload.scheme_code
    )
    res = await db.execute(q)
    existing = res.scalar_one_or_none()

    # Fetch live NAV
    nav_info = await fetch_scheme_nav_details(payload.scheme_code)
    latest_nav = nav_info["latest_nav"] if nav_info else payload.avg_buy_nav
    prev_nav = nav_info["prev_nav"] if nav_info else payload.avg_buy_nav
    nav_date = nav_info["latest_nav_date"] if nav_info else ""

    invested = round(payload.units * payload.avg_buy_nav, 2)

    if existing:
        existing.units = payload.units
        existing.avg_buy_nav = payload.avg_buy_nav
        existing.invested_amount = invested
        existing.category = payload.category
        if latest_nav:
            existing.latest_nav = latest_nav
            existing.prev_nav = prev_nav
            existing.latest_nav_date = nav_date
    else:
        new_holding = UserHolding(
            user_id=user.id,
            scheme_code=payload.scheme_code,
            scheme_name=payload.scheme_name,
            category=payload.category,
            units=payload.units,
            avg_buy_nav=payload.avg_buy_nav,
            invested_amount=invested,
            latest_nav=latest_nav,
            prev_nav=prev_nav,
            latest_nav_date=nav_date,
        )
        db.add(new_holding)

    await db.commit()

    # Re-evaluate portfolio
    summary = await evaluate_portfolio_and_run_sentinel(user_id=user.id, db=db)
    return {"status": "success", "summary": summary}


@router.delete("/holdings/{holding_id}")
async def delete_holding(
    holding_id: int,
    user: User = Depends(get_or_create_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a holding by ID."""
    q = select(UserHolding).where(
        UserHolding.id == holding_id,
        UserHolding.user_id == user.id
    )
    res = await db.execute(q)
    holding = res.scalar_one_or_none()
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found")

    await db.delete(holding)
    await db.commit()

    summary = await evaluate_portfolio_and_run_sentinel(user_id=user.id, db=db)
    return {"status": "success", "summary": summary}


@router.post("/sync-navs")
async def sync_latest_navs(
    user: User = Depends(get_or_create_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Manually triggers the official 9:00 PM AMFI closing NAV sync across all portfolio holdings.
    Runs Sentinel Agent evaluation immediately.
    """
    summary = await evaluate_portfolio_and_run_sentinel(
        user_id=user.id,
        db=db,
        force_sync_amfi=True
    )
    return {
        "status": "success",
        "message": "Closing NAVs synchronized with official AMFI feed.",
        "summary": summary
    }

@router.post("/upload-statement")
async def upload_statement(
    file: UploadFile = File(...),
    user: User = Depends(get_or_create_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload and parse CAMS / KFintech Consolidated Account Statement (CAS PDF, CSV, Excel),
    resolve schemes to official AMFI codes, and populate user's verified holdings.
    """
    content = await file.read()
    result = await parse_and_import_statement(
        file_bytes=content,
        filename=file.filename or "statement.csv",
        user_id=user.id,
        db=db
    )
    summary = await evaluate_portfolio_and_run_sentinel(user_id=user.id, db=db)
    return {
        "status": "success",
        "imported_count": result.get("imported_count", 0),
        "summary": summary
    }

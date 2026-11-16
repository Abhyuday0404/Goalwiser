import os
from datetime import datetime, timezone
from pathlib import Path
from typing import AsyncGenerator

from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Float, select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base

from dotenv import load_dotenv

# Load .env from Goalwiser project root
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=_ENV_FILE, override=False)

# Database directory and SQLite file path
DB_DIR = Path(__file__).resolve().parent
SQLITE_DB_PATH = DB_DIR / "goalwiser.db"

# SQLite Database URL
DATABASE_URL = f"sqlite+aiosqlite:///{SQLITE_DB_PATH.as_posix()}"

# Configure SQLite engine with check_same_thread=False
engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    connect_args={"check_same_thread": False}
)
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

print(f"GoalWiser Database Engine initialized with SQLite: {SQLITE_DB_PATH.as_posix()}")

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)
    preferences = Column(Text, nullable=True)  # JSON-encoded profile or preferences
    latest_report = Column(Text, nullable=True)  # JSON-encoded latest analysis report

    def to_dict(self):
        import json
        report_data = None
        if self.latest_report:
            try:
                report_data = json.loads(self.latest_report)
            except Exception:
                report_data = None

        return {
            "id": self.id,
            "email": self.email,
            "full_name": self.full_name,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "latest_report": report_data,
        }


class UserHolding(Base):
    __tablename__ = "user_holdings"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, index=True, nullable=False)
    scheme_code = Column(String(50), nullable=False, index=True)
    scheme_name = Column(String(255), nullable=False)
    category = Column(String(50), default="Equity", nullable=False)  # Equity, Debt, Gold, REIT
    units = Column(Float, default=0.0, nullable=False)
    avg_buy_nav = Column(Float, default=0.0, nullable=False)
    invested_amount = Column(Float, default=0.0, nullable=False)
    latest_nav = Column(Float, default=0.0, nullable=True)
    prev_nav = Column(Float, default=0.0, nullable=True)
    latest_nav_date = Column(String(30), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        latest = self.latest_nav if (self.latest_nav is not None and self.latest_nav > 0) else (self.avg_buy_nav or 0.0)
        prev = self.prev_nav if (self.prev_nav is not None and self.prev_nav > 0) else latest
        current_value = round(self.units * latest, 2)
        pnl = round(current_value - self.invested_amount, 2)
        pnl_pct = round((pnl / self.invested_amount * 100), 2) if self.invested_amount > 0 else 0.0
        daily_pnl = round(self.units * (latest - prev), 2)
        daily_pnl_pct = round(((latest - prev) / prev * 100), 2) if prev > 0 else 0.0

        return {
            "id": self.id,
            "user_id": self.user_id,
            "scheme_code": self.scheme_code,
            "scheme_name": self.scheme_name,
            "category": self.category,
            "units": self.units,
            "avg_buy_nav": self.avg_buy_nav,
            "invested_amount": self.invested_amount,
            "latest_nav": latest,
            "prev_nav": prev,
            "latest_nav_date": self.latest_nav_date,
            "current_value": current_value,
            "pnl": pnl,
            "pnl_pct": pnl_pct,
            "daily_pnl": daily_pnl,
            "daily_pnl_pct": daily_pnl_pct,
        }


class SentinelAlert(Base):
    __tablename__ = "sentinel_alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, index=True, nullable=False)
    alert_type = Column(String(50), nullable=False)  # rebalance_drift, market_pullback, tax_harvesting, milestone, healthy
    severity = Column(String(20), default="info", nullable=False)  # info, warning, action, positive
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    action_recommendation = Column(Text, nullable=True)
    read_status = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "alert_type": self.alert_type,
            "severity": self.severity,
            "title": self.title,
            "message": self.message,
            "action_recommendation": self.action_recommendation,
            "read_status": self.read_status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class PortfolioSnapshot(Base):
    __tablename__ = "portfolio_snapshots"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, index=True, nullable=False)
    snapshot_date = Column(String(20), index=True, nullable=False)  # YYYY-MM-DD
    total_invested = Column(Float, default=0.0, nullable=False)
    total_current_value = Column(Float, default=0.0, nullable=False)
    daily_pnl = Column(Float, default=0.0, nullable=False)
    daily_pnl_pct = Column(Float, default=0.0, nullable=False)
    category_split_json = Column(Text, nullable=True)  # JSON { "Equity": 57.0, "Debt": 33.0, ... }
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        import json
        split = {}
        if self.category_split_json:
            try:
                split = json.loads(self.category_split_json)
            except Exception:
                split = {}
        return {
            "id": self.id,
            "user_id": self.user_id,
            "snapshot_date": self.snapshot_date,
            "total_invested": self.total_invested,
            "total_current_value": self.total_current_value,
            "daily_pnl": self.daily_pnl,
            "daily_pnl_pct": self.daily_pnl_pct,
            "category_split": split,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


async def init_db():
    """Create all SQLite database tables if they do not exist, and perform safe migrations."""
    global engine, AsyncSessionLocal
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            # Safe migration: ensure latest_report column exists if database was created previously
            from sqlalchemy import text
            try:
                await conn.execute(text("ALTER TABLE users ADD COLUMN latest_report TEXT"))
            except Exception:
                pass  # Column already exists
        print(f"[OK] GoalWiser SQLite database schema initialized ({SQLITE_DB_PATH.name}).")
    except Exception as e:
        print(f"[ERROR] Failed to initialize SQLite database: {e}")
        raise e


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for obtaining an async database session in FastAPI routes."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

import os
from datetime import datetime, timezone
from pathlib import Path
from typing import AsyncGenerator

from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, select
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
            "has_report": bool(self.latest_report),
            "latest_report": report_data,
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

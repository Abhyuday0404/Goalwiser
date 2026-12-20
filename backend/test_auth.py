import asyncio
import sys
import os
os.environ.setdefault("JWT_SECRET_KEY", "test-only-key-" + "0" * 32)
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import backend.database as db
from backend.database import init_db, User
from backend.auth import hash_password, verify_password, create_access_token, decode_access_token
from sqlalchemy import select


async def test_auth_flow():
    print("1. Initializing database...")
    await init_db()
    print("[OK] Database initialized successfully.")

    print("\n2. Testing password hashing and verification...")
    pwd = "InstitutionalPassword@2026"
    hashed = hash_password(pwd)
    assert hashed != pwd, "Hash matches plain password"
    assert verify_password(pwd, hashed) is True, "Password verification failed"
    assert verify_password("WrongPassword123", hashed) is False, "False positive in password verification"
    print("[OK] Password hashing & verification work as expected.")

    print("\n3. Testing JWT creation and decoding...")
    token = create_access_token({"sub": "101", "email": "advisor@goalwiser.ai"})
    payload = decode_access_token(token)
    assert payload is not None, "Failed to decode JWT"
    assert payload["sub"] == "101", "Payload sub mismatch"
    assert payload["email"] == "advisor@goalwiser.ai", "Payload email mismatch"
    print("[OK] JWT creation and decoding verified.")

    print("\n4. Testing User database CRUD operations...")
    test_email = "test_investor@goalwiser.ai"
    async with db.AsyncSessionLocal() as session:
        # Clean up existing test user if present
        stmt = select(User).where(User.email == test_email)
        result = await session.execute(stmt)
        user = result.scalar_one_or_none()
        if user:
            await session.delete(user)
            await session.commit()

        # Create new user
        new_user = User(
            email=test_email,
            full_name="Lakshya Test User",
            hashed_password=hash_password("Secret123!"),
            is_active=True
        )
        session.add(new_user)
        await session.commit()
        await session.refresh(new_user)
        print(f"[OK] User created in DB with ID: {new_user.id}")

        # Fetch and verify
        stmt = select(User).where(User.email == test_email)
        result = await session.execute(stmt)
        fetched = result.scalar_one_or_none()
        assert fetched is not None, "User not found in DB"
        assert fetched.full_name == "Lakshya Test User", "User full name mismatch"
        assert verify_password("Secret123!", fetched.hashed_password) is True, "Stored password verify failed"
        print(f"[OK] Verified DB retrieval for {fetched.email}")

    print("\n All Backend Auth & DB tests passed successfully!")


if __name__ == "__main__":
    asyncio.run(test_auth_flow())

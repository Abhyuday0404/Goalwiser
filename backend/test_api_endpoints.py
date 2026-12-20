import asyncio
import sys
import os
os.environ.setdefault("JWT_SECRET_KEY", "test-only-key-" + "0" * 32)
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from httpx import AsyncClient, ASGITransport
from backend.main import app
from backend.database import init_db


async def test_api_routes():
    print("Initializing test database...")
    await init_db()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        print("\n1. Testing User Registration (POST /api/auth/register)...")
        reg_payload = {
            "email": "test_investor_api@goalwiser.ai",
            "password": "SecurePassword123!",
            "full_name": "Aditi Sharma",
        }
        res = await client.post("/api/auth/register", json=reg_payload)
        assert res.status_code in [201, 400], f"Unexpected status: {res.status_code}, {res.text}"
        
        if res.status_code == 201:
            data = res.json()
            assert "access_token" in data, "Token missing in register response"
            assert data["user"]["email"] == "test_investor_api@goalwiser.ai"
            print("[OK] Registration succeeded and returned JWT access token.")
        else:
            print("[OK] User already exists (idempotent test).")

        print("\n2. Testing Duplicate User Registration...")
        dup_res = await client.post("/api/auth/register", json=reg_payload)
        assert dup_res.status_code == 400, f"Expected 400 for duplicate, got {dup_res.status_code}"
        print("[OK] Duplicate registration correctly rejected with 400.")

        print("\n3. Testing Login (POST /api/auth/login)...")
        login_res = await client.post("/api/auth/login", json={
            "email": "test_investor_api@goalwiser.ai",
            "password": "SecurePassword123!",
        })
        assert login_res.status_code == 200, f"Login failed: {login_res.text}"
        login_data = login_res.json()
        token = login_data["access_token"]
        assert token, "Login did not return token"
        print("[OK] Login succeeded with valid JWT access token.")

        print("\n4. Testing Login with Invalid Password...")
        bad_login = await client.post("/api/auth/login", json={
            "email": "test_investor_api@goalwiser.ai",
            "password": "WrongPassword!",
        })
        assert bad_login.status_code == 401, f"Expected 401, got {bad_login.status_code}"
        print("[OK] Invalid credentials correctly rejected with 401.")

        print("\n5. Testing Protected Route (GET /api/auth/me)...")
        me_res = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me_res.status_code == 200, f"Failed /api/auth/me: {me_res.text}"
        me_data = me_res.json()
        assert me_data["email"] == "test_investor_api@goalwiser.ai"
        assert me_data["full_name"] == "Aditi Sharma"
        print(f"[OK] Protected /me route returned verified user: {me_data['full_name']} ({me_data['email']})")

        print("\n6. Testing /api/auth/me with invalid token...")
        bad_me_res = await client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.value"})
        assert bad_me_res.status_code == 401, f"Expected 401, got {bad_me_res.status_code}"
        print("[OK] Invalid Bearer token correctly rejected with 401.")

    print("\n All API Authentication endpoints tested and working flawlessly!")


if __name__ == "__main__":
    asyncio.run(test_api_routes())

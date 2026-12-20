"""Test settings: a throwaway signing key, so tests need no .env file."""
import os
os.environ.setdefault("JWT_SECRET_KEY", "test-only-key-" + "0" * 32)

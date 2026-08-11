"""
cache.py — Local JSON cache for Lakshya tool functions
=======================================================
Provides a file-backed cache so demo-day runs don't depend on live
API availability. Cache entries expire after TTL_SECONDS (default 7 days).

Usage
-----
    from tools.cache import get_cached, set_cached

    data = get_cached("fd_rates")
    if data is None:
        data = fetch_from_api(...)
        set_cached("fd_rates", data)
"""

from __future__ import annotations

import json
import os
import time
from pathlib import Path

# Cache directory: backend/tools/.cache/
_CACHE_DIR = Path(__file__).parent / ".cache"
_CACHE_DIR.mkdir(exist_ok=True)

# Default TTL: 7 days (604800 seconds). FD/SGB data changes infrequently.
TTL_SECONDS: int = int(os.getenv("LAKSHYA_CACHE_TTL", 604800))


def _cache_path(key: str) -> Path:
    safe_key = key.replace("/", "_").replace(":", "_")
    return _CACHE_DIR / f"{safe_key}.json"


def get_cached(key: str) -> dict | list | None:
    """
    Retrieve a cached value by key.

    Returns None if the key doesn't exist or has expired.
    """
    path = _cache_path(key)
    if not path.exists():
        return None
    try:
        with path.open("r", encoding="utf-8") as f:
            entry = json.load(f)
        if time.time() - entry["timestamp"] > TTL_SECONDS:
            path.unlink(missing_ok=True)
            return None
        return entry["data"]
    except (json.JSONDecodeError, KeyError):
        path.unlink(missing_ok=True)
        return None


def set_cached(key: str, data: dict | list) -> None:
    """
    Store a value in the cache under the given key.
    Overwrites any existing entry for the same key.
    """
    path = _cache_path(key)
    entry = {"timestamp": time.time(), "data": data}
    with path.open("w", encoding="utf-8") as f:
        json.dump(entry, f, ensure_ascii=False, indent=2)


def clear_cache(key: str | None = None) -> None:
    """
    Clear one cache entry (by key) or the entire cache (key=None).
    """
    if key is not None:
        _cache_path(key).unlink(missing_ok=True)
    else:
        for f in _CACHE_DIR.glob("*.json"):
            f.unlink(missing_ok=True)


def list_cache_keys() -> list[str]:
    """Return all unexpired cache keys."""
    keys = []
    for f in _CACHE_DIR.glob("*.json"):
        try:
            with f.open("r", encoding="utf-8") as fh:
                entry = json.load(fh)
            if time.time() - entry["timestamp"] <= TTL_SECONDS:
                keys.append(f.stem)
        except (json.JSONDecodeError, KeyError):
            continue
    return keys

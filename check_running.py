"""Check whether the GoalWiser backend and frontend are running."""

import argparse
import json
from urllib.error import HTTPError, URLError
from urllib.request import urlopen


def check_url(name: str, url: str) -> bool:
    try:
        with urlopen(url, timeout=5) as response:
            body = response.read().decode("utf-8", errors="replace")
            print(f"[OK] {name}: HTTP {response.status} - {url}")
            if name == "Backend health":
                try:
                    health = json.loads(body)
                    print(f"     status={health.get('status', 'unknown')}")
                    print(f"     ollama_reachable={health.get('ollama_reachable', 'unknown')}")
                except json.JSONDecodeError:
                    print("     response was not valid JSON")
            return True
    except HTTPError as error:
        print(f"[FAIL] {name}: HTTP {error.code} - {url}")
    except URLError as error:
        print(f"[DOWN] {name}: {error.reason} - {url}")
    except TimeoutError:
        print(f"[DOWN] {name}: timed out - {url}")
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Check GoalWiser services.")
    parser.add_argument("--backend", default="http://127.0.0.1:8000")
    parser.add_argument("--frontend", default="http://127.0.0.1:5173")
    parser.add_argument("--skip-frontend", action="store_true")
    args = parser.parse_args()

    print("GoalWiser running check\n")
    backend_ok = check_url("Backend health", f"{args.backend.rstrip('/')}/health")
    frontend_ok = True
    if not args.skip_frontend:
        frontend_ok = check_url("Frontend", args.frontend)

    print()
    if backend_ok and frontend_ok:
        print("GoalWiser is running.")
        return 0
    if backend_ok:
        print("Backend is running; frontend is not reachable.")
    else:
        print("GoalWiser backend is not running.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
"""Quick test for lookup_instruments static paths (no API key needed)."""
import sys
sys.path.insert(0, ".")

from tools.lookup_instruments import lookup_instruments

tests = [
    ("Conservative, 5yr equity — no stocks expected",
     dict(asset_class="equity", risk_profile="Conservative", timeline_years=5)),
    ("Conservative, 12yr equity — stocks included",
     dict(asset_class="equity", risk_profile="Conservative", timeline_years=12)),
    ("Moderate, 8yr equity — stocks included",
     dict(asset_class="equity", risk_profile="Moderate", timeline_years=8)),
    ("Aggressive, 6yr equity — no stocks (timeline<=7)",
     dict(asset_class="equity", risk_profile="Aggressive", timeline_years=6)),
    ("Debt, 2yr (short) — FD + Liquid",
     dict(asset_class="debt", risk_profile="Moderate", timeline_years=2)),
    ("Debt, 5yr (long) — Debt MF + FD + PPF",
     dict(asset_class="debt", risk_profile="Conservative", timeline_years=5)),
    ("Gold, 9yr — SGB preferred",
     dict(asset_class="gold", risk_profile="Aggressive", timeline_years=9)),
    ("Gold, 5yr — Gold ETF",
     dict(asset_class="gold", risk_profile="Conservative", timeline_years=5)),
    ("REIT",
     dict(asset_class="reit", risk_profile="Moderate", timeline_years=7)),
]

all_passed = True
for label, kwargs in tests:
    result = lookup_instruments(**kwargs)
    types = [i["type"] for i in result]
    has_stocks = any("Individual Stocks" in t for t in types)
    print(f"\n  {label}")
    for i in result:
        print(f"    + {i['name']}")
    # Validate stock guardrails
    if "Conservative" in label and "5yr" in label and has_stocks:
        print("  FAIL: stocks should NOT appear for Conservative 5yr")
        all_passed = False
    if "Conservative" in label and "12yr" in label and not has_stocks:
        print("  FAIL: stocks SHOULD appear for Conservative 12yr")
        all_passed = False
    if "Aggressive" in label and "6yr" in label and has_stocks:
        print("  FAIL: stocks should NOT appear for Aggressive 6yr")
        all_passed = False

print("\n" + ("All tests passed." if all_passed else "SOME TESTS FAILED."))

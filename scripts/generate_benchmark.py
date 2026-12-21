"""Generate deterministic, internally consistent synthetic OHLCV sample bars.

Uses a fully specified 32-bit LCG, not an exchange or external market feed.
"""
import csv
from datetime import date, timedelta
from pathlib import Path

state = 42


def uniform():
    global state
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296


close = 100.0
rows = []
for i in range(180):
    opening = close
    close *= 1 + 0.00035 + (uniform() - 0.5) * 0.025
    high = max(opening, close) * 1.004
    low = min(opening, close) * 0.996
    rows.append({
        "date": (date(2025, 1, 1) + timedelta(days=i)).isoformat(),
        "open": f"{opening:.4f}",
        "high": f"{high:.4f}",
        "low": f"{low:.4f}",
        "close": f"{close:.4f}",
        "volume": str(50000 + int(uniform() * 150001)),
    })

path = Path(__file__).resolve().parents[1] / "data" / "synthetic_prices.csv"
path.parent.mkdir(exist_ok=True)
with path.open("w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["date", "open", "high", "low", "close", "volume"], lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
print(f"Wrote {len(rows)} synthetic bars to {path}")

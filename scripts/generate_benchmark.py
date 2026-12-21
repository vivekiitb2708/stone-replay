"""Generate deterministic synthetic OHLCV bars. No real-market claims."""
import csv
import random
from datetime import date, timedelta
from pathlib import Path

rng = random.Random(42)
price = 100.0
day = date(2025, 1, 1)
rows = []
for i in range(180):
    price *= 1 + 0.00035 + rng.gauss(0, 0.011)
    rows.append({
        "date": (day + timedelta(days=i)).isoformat(),
        "open": f"{price * (1 + rng.gauss(0, .002)):.4f}",
        "high": f"{price * 1.008:.4f}",
        "low": f"{price * .992:.4f}",
        "close": f"{price:.4f}",
        "volume": str(rng.randrange(50000, 200001)),
    })
path = Path(__file__).resolve().parents[1] / "data" / "synthetic_prices.csv"
path.parent.mkdir(exist_ok=True)
with path.open("w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["date", "open", "high", "low", "close", "volume"])
    writer.writeheader()
    writer.writerows(rows)
print(f"Wrote {len(rows)} synthetic bars to {path}")

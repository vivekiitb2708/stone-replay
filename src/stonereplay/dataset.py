"""Read the checked-in, seeded synthetic benchmark from disk."""
import csv
from pathlib import Path

from .engine import Bar

BENCHMARK = Path(__file__).resolve().parents[2] / "data" / "synthetic_prices.csv"


def load_benchmark() -> list[Bar]:
    with BENCHMARK.open(newline="", encoding="utf-8") as f:
        return [Bar(row["date"], float(row["close"])) for row in csv.DictReader(f)]

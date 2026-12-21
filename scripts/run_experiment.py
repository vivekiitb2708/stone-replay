"""Re-run the declared default research configuration."""
import json
from pathlib import Path

from stonereplay.dataset import load_benchmark
from stonereplay.engine import replay

result = replay(load_benchmark(), window=5, fee_bps=5)
out = Path(__file__).resolve().parents[1] / "results" / "sample_results.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
print(f"Wrote replay to {out}")

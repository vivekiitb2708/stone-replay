# StoneReplay

**Reproducible market replay and strategy evaluation.**

StoneReplay is an open-source research-grade starter for replaying historical OHLCV price series, evaluating transparent trading rules, and comparing results against buy-and-hold. It is **not** a trading signal service or an investment recommendation.

## What it does

- FastAPI backend exposing deterministic market replay and performance metrics.
- Zero-dependency interactive HTML dashboard under `site/`.
- Seeded synthetic OHLCV benchmark, explicitly labeled as synthetic.
- Python unit tests and GitHub Actions CI.
- Architecture documentation, research protocol, commercialization roadmap.

## Local development

```bash
python -m pip install -e '.[dev]'
uvicorn stonereplay.api:app --reload
# open http://127.0.0.1:8000
pytest -q
```

Visit `/docs` for interactive OpenAPI documentation; `GET /api/v1/benchmarks`, `GET /api/v1/market`, and `POST /api/v1/replay` provide a simple deterministic interface. The dashboard can also be viewed statically from `site/index.html` but live replay requires the API.

## Reproducibility

Run `python scripts/generate_benchmark.py` to regenerate a fixed-seed synthetic dataset. `python scripts/run_experiment.py` writes results to `results/sample_results.json`. Synthetic results prove API and calculation behavior, **not** real-world profitability.

## Project status

**v0.1 research prototype.** No live broker integration, validated historical dataset, third-party validation, customer pilots, deployed SaaS, or demonstration video yet. Contributions and experimental replications welcome.

See [architecture](docs/ARCHITECTURE.md), [research protocol](docs/RESEARCH.md), [roadmap](docs/ROADMAP.md), and [license](LICENSE).
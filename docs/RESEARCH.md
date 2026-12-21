# Technical research protocol — v0.1

## Research question

Can a trivial causal moving-average rule be evaluated with a deterministic replay implementation that does not use future observations?

## Baselines

The engine compares a long/cash SMA rule against buy-and-hold on the same indexed start and end dates. Metrics: total return, maximum drawdown, annualized volatility and zero-risk-free-rate Sharpe. Equity begins at 1.0. Sample standard deviation with a 252-bar convention annualizes daily volatility.

## Dataset provenance

`data/synthetic_prices.csv` is **synthetic**, generated with Python `random.Random(42)` and a deliberately simplistic Gaussian return process. It is not an external, original observational financial dataset; it is an originally generated simulation fixture.

## Experiment

```bash
python scripts/generate_benchmark.py
python scripts/run_experiment.py
pytest -q
```

Defaults: 5-bar trailing SMA, 5 basis point fee per allocation change, a long-or-cash position, and execution over the next bar. No parameter fitting, train/test split, multiple-testing correction or real-market evaluation has been performed.

## Limitations / independent validation

Until a licensed, versioned, adjusted historical data source and a holdout validation protocol are integrated, do not draw claims about trading profitability. Future research should include transaction-cost sensitivity, bootstrap confidence intervals, benchmark comparisons, time-zone/calendar semantics, corporate actions and external reproducibility.

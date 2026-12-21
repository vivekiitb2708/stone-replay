"""Deterministic long-or-cash strategy replay; no lookahead or leverage."""
from __future__ import annotations

from dataclasses import dataclass
from math import isfinite, sqrt
from statistics import mean, stdev


@dataclass(frozen=True)
class Bar:
    date: str
    close: float


def _max_drawdown(equity: list[float]) -> float:
    high = equity[0]
    worst = 0.0
    for value in equity:
        high = max(high, value)
        worst = max(worst, (high - value) / high)
    return round(worst, 6)


def _metrics(equity: list[float]) -> dict:
    returns = [equity[i] / equity[i - 1] - 1 for i in range(1, len(equity))]
    vol = stdev(returns) if len(returns) > 1 else 0.0
    return {
        "total_return": round(equity[-1] / equity[0] - 1, 6),
        "max_drawdown": _max_drawdown(equity),
        "annualized_volatility": round(vol * sqrt(252), 6),
        "sharpe_zero_rf": round(mean(returns) / vol * sqrt(252), 6) if vol else None,
    }


def replay(bars: list[Bar], window: int = 5, fee_bps: float = 5.0) -> dict:
    """Replay a causal close-price SMA signal with next-bar execution.

    Signal is computed using close[i-1], then position is applied to close[i-1]->close[i].
    Prices must be adjusted and chronologically sorted for real datasets.
    """
    if len(bars) < max(3, window + 2):
        raise ValueError("Need at least window + 2 chronological bars")
    if not 2 <= window <= 100:
        raise ValueError("window must be between 2 and 100")
    if not isfinite(fee_bps) or not 0 <= fee_bps <= 100:
        raise ValueError("fee_bps must be between 0 and 100")
    if any(not isfinite(b.close) or b.close <= 0 for b in bars):
        raise ValueError("close prices must be finite and positive")
    if any(bars[i].date >= bars[i + 1].date for i in range(len(bars) - 1)):
        raise ValueError("dates must be strictly increasing")

    strategy = [1.0]
    benchmark = [1.0]
    position = 0
    trades = []
    series = [{"date": bars[0].date, "strategy": 1.0, "buy_hold": 1.0, "position": 0}]
    cost = fee_bps / 10000
    for i in range(1, len(bars)):
        prior = bars[i - 1]
        target = 0
        if i >= window:
            history = [b.close for b in bars[i - window:i]]
            target = int(prior.close > mean(history))
        turnover = abs(target - position)
        gross = 1 + target * (bars[i].close / prior.close - 1)
        strategy.append(strategy[-1] * (1 - cost * turnover) * gross)
        benchmark.append(benchmark[-1] * bars[i].close / prior.close)
        if turnover:
            trades.append({"date": bars[i].date, "action": "BUY" if target else "SELL", "fee_bps": fee_bps})
        position = target
        series.append({"date": bars[i].date, "strategy": round(strategy[-1], 8), "buy_hold": round(benchmark[-1], 8), "position": position})
    return {
        "configuration": {"window": window, "fee_bps": fee_bps, "execution": "next-bar", "annualization": 252},
        "metrics": {"strategy": _metrics(strategy), "buy_hold": _metrics(benchmark)},
        "trades": trades,
        "series": series,
        "disclaimer": "Synthetic benchmark. Not financial advice; not evidence of profitable live trading.",
    }

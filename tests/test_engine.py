import pytest

from stonereplay.engine import Bar, replay

BARS = [Bar(f"2025-01-{d:02}", float(v)) for d, v in enumerate([100, 101, 103, 102, 106, 108, 104, 110, 112], 1)]


def test_determinism():
    assert replay(BARS, window=3) == replay(BARS, window=3)


def test_fee_never_improves_strategy_on_same_path():
    assert replay(BARS, window=3, fee_bps=50)["metrics"]["strategy"]["total_return"] <= replay(BARS, window=3, fee_bps=0)["metrics"]["strategy"]["total_return"]


def test_lookahead_is_avoided_by_initial_flat_position():
    r = replay(BARS, window=3)
    assert all(x["position"] == 0 for x in r["series"][:3])


def test_invalid_data_rejected():
    with pytest.raises(ValueError):
        replay(BARS[::-1], window=3)
    with pytest.raises(ValueError):
        replay(BARS, window=2, fee_bps=-1)


def test_terminal_benchmark_value():
    r = replay(BARS, window=3)
    assert r["metrics"]["buy_hold"]["total_return"] == pytest.approx(0.12, abs=1e-6)

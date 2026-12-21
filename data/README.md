# Synthetic benchmark v1

The tracked `synthetic_prices.csv` is generated with `python scripts/generate_benchmark.py` using Python's `random.Random(42)`. It represents 180 illustrative daily bars from 2025-01-01 onward; dates include weekends (therefore **not actual exchange sessions**). `open` prices are separately sampled and are not guaranteed to lie inside the generated high/low interval. The initial research engine uses only `date` and `close`; **do not treat these rows as valid market OHLCV or use them to claim real-world strategy performance**.

The dataset is intended solely as a deterministic software-testing fixture. Future versions will use valid OHLCV construction, realistic calendars, documented vendor provenance and adjusted real market data.
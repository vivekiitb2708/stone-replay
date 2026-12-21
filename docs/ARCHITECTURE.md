# Architecture

```mermaid
flowchart LR
  UI[Interactive dashboard] -->|POST /api/v1/replay| API[FastAPI request validation]
  API --> ENGINE[Causal SMA engine]
  DATA[Seeded synthetic CSV] --> LOADER[CSV data loader]
  LOADER --> ENGINE
  ENGINE --> RESULT[Positions, trades and equity series]
  RESULT --> API
  API --> UI
  ENGINE --> TESTS[Pytest regression suite]
  TESTS --> CI[GitHub Actions]
```

## Guarantees and limits

The strategy uses yesterday's close and preceding prices to set exposure over the next close-to-close bar. A fee is applied on position changes. The prototype assumes frictionless next-bar close-to-close returns apart from the explicit fee. It omits slippage, market impact, borrow costs, calendars, dividends, survivorship bias and portfolio constraints. Data access is local and intentionally deterministic.

## API

- `GET /api/v1/health`
- `GET /api/v1/benchmarks`
- `GET /api/v1/market`
- `POST /api/v1/replay` with `{"window":5,"fee_bps":5}`

An interactive OpenAPI document is served at `/docs`.

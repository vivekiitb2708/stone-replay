# StoneReplay · FX Lab

Can a six-month timing rule outperform holding USD after conversion costs? Explore USD/INR, USD/JPY and USD/CAD one pair at a time, isolate strategies, save experiments and export the monthly ledger. This branch is a financial research prototype separate from the retail evaluation concept in the repository description.

[Two-minute captioned walkthrough](site/demo.mp4) · [Research note](REPORT.md) · [Benchmark outputs](results/reference.json)

[Hosted pilot and privacy details](HOSTING.md)

## Run locally

Use Node.js 24. No package install, external data feed or API key is required.

```sh
node --test test.mjs
node benchmark.mjs
node server.mjs
```

Open http://127.0.0.1:8000/ for the dashboard or http://127.0.0.1:8000/pilot.html for the introduction. Change cost from 10 to 50 bps, save both runs, then open History. Select a strategy in the legend to hide it. CSV includes all four strategies. Download report creates an offline HTML chart and risk table. Print report supports saving to PDF through the browser.

## Deployment

Serve the contents of site/ over HTTP for guest mode. CI packages these files after tests pass. Guest history stays in local storage on this browser. Clearing site data removes it. Server mode adds accounts. Run a single Node process from a persistent writable working directory behind an HTTPS reverse proxy, set ORIGIN to the exact external origin without a trailing slash and proxy to loopback port 8000. Back up lab.sqlite outside the web root. Use an edge request limit because the built-in login limiter sees the proxy address. Restrict access to invited testers. Account recovery and deletion tooling are pending.

```mermaid
flowchart TD
  D[Monthly rates] --> M[Shared replay module]
  M --> B[Interactive dashboard]
  M --> A[Node HTTP API]
  M --> R[Benchmark snapshots]
  B --> G[Guest browser history]
  B --> A
  A --> S[SQLite accounts and runs]
  B --> E[CSV and print report]
```

## Standalone Node HTTP API

The [earlier synthetic FastAPI prototype](https://github.com/vivekiitb2708/stone-replay/tree/8e1d3944e0e57773a3cfce366a344b28665f5ace) remains in Git history. This revision changes runtime and endpoints so the browser, tests and API execute one model. Existing clients need to migrate.

All routes use /api/v1. Send POST bodies as JSON objects with Content-Type application/json. Store the returned HttpOnly session cookie for account requests. It expires after 24 hours.

| Method | Path | Contract |
|---|---|---|
| GET | /health | Returns status ok |
| GET | /market | Monthly month, price (INR), JPY and CAD fields per USD |
| POST | /replay | Optional currency (INR by default, JPY or CAD) and integer start (2003 onward), end (later than start through 2025), window (2–24 months), cost (0–200 bps). Defaults 2010, 2025, 6, 10. Returns dataset, config and runs with summaries and monthly points |
| POST | /register or /login | name (3–32 ASCII letters, digits or underscores), password (12–128 characters). Returns session cookie, name and items |
| GET | /history | Latest 50 configurations and epoch millisecond timestamps for this account. Guests receive null name and empty items |
| POST | /history | Same inputs as replay. Requires session. Returns 201 and updated history |
| POST | /logout | Send {} to invalidate current session |

```sh
curl -H 'Content-Type: application/json' -d '{"cost":50}' http://127.0.0.1:8000/api/v1/replay
```

Errors return an error string. Codes include 401 for invalid login or missing session, 403 for origin or content type, 409 for duplicate names, 413 for large bodies, 422 for invalid input and 429 for login throttling.

## Pilot validation

Ask a researcher or educator to reproduce the 10 and 50 bps runs without coaching, restore the first run and export the ledger. Record time, incorrect interpretations, blockers and whether they would use it again. Signed-in testers can submit private feedback on the hosted dashboard. No independent customer result is claimed.

MIT covers software. See the research note for the separate data licence.

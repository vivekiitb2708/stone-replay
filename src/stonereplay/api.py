"""FastAPI endpoints and dashboard hosting."""
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from .dataset import load_benchmark
from .engine import replay

app = FastAPI(title="StoneReplay API", version="0.1.0",
              description="Deterministic OHLCV research prototype; synthetic data only.")


class ReplayRequest(BaseModel):
    window: int = Field(default=5, ge=2, le=100)
    fee_bps: float = Field(default=5.0, ge=0, le=100, allow_inf_nan=False)


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "version": "0.1.0"}


@app.get("/api/v1/benchmarks")
def benchmarks():
    return [{"id": "synthetic-v1", "type": "synthetic", "seed": 42,
             "limitations": "Illustrative prices; not suitable for investment inference."}]


@app.get("/api/v1/market")
def market():
    return {"dataset": "synthetic-v1", "bars": [vars(b) for b in load_benchmark()]}


@app.post("/api/v1/replay")
def run_replay(request: ReplayRequest):
    try:
        return replay(load_benchmark(), request.window, request.fee_bps)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/", include_in_schema=False)
def homepage():
    return FileResponse(Path(__file__).resolve().parents[2] / "site" / "index.html")

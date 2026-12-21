from fastapi.testclient import TestClient

from stonereplay.api import app

client = TestClient(app)


def test_health():
    assert client.get("/api/v1/health").json()["status"] == "ok"


def test_benchmark_explicitly_synthetic():
    assert client.get("/api/v1/benchmarks").json()[0]["type"] == "synthetic"


def test_replay_schema():
    response = client.post("/api/v1/replay", json={"window": 5, "fee_bps": 5})
    assert response.status_code == 200
    body = response.json()
    assert len(body["series"]) > 30
    assert "max_drawdown" in body["metrics"]["strategy"]


def test_bad_window_rejected():
    assert client.post("/api/v1/replay", json={"window": 1}).status_code == 422

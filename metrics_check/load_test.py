"""Warm up and load-test RiskRadar's Spring transaction route or FastAPI /score."""

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import json
import math
import os
import time
import uuid

import requests


def nearest_rank(values: list[float], percentile: float) -> float | None:
    if not values:
        return None
    ordered = sorted(values)
    return ordered[max(0, math.ceil(percentile * len(ordered)) - 1)]


def spring_payload() -> dict:
    suffix = uuid.uuid4().hex
    return {
        "transactionRef": f"RRBENCH-{suffix}",
        "accountId": f"RRBENCH-{suffix[:12]}",
        "amount": 245.75,
        "merchantCategory": "benchmark",
        "transactionTime": datetime.now(timezone.utc).isoformat(),
        "rawFeatures": {"v1": -0.4, "v2": 0.2, "v3": 0.1},
    }


def ml_payload() -> dict:
    return {
        "account_id": f"RRBENCH-{uuid.uuid4().hex[:12]}",
        "amount": 245.75,
        "amount_log": 5.507,
        "hour_of_day": datetime.now(timezone.utc).hour,
        "tx_count_last_1h_per_account": 0.0,
        "tx_count_last_24h_per_account": 0.0,
        "avg_amount_last_24h_per_account": 0.0,
        "time_since_last_tx_per_account": 86400.0,
        "raw_features": {"v1": -0.4, "v2": 0.2, "v3": 0.1},
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=["spring", "ml"], required=True)
    parser.add_argument("--requests", type=int, default=500)
    parser.add_argument("--concurrency", type=int, choices=[10, 50], required=True)
    parser.add_argument("--warmup", type=int, default=25)
    args = parser.parse_args()
    if args.requests < 500:
        parser.error("--requests must be at least 500")

    timeout = 180
    # Use IPv4 loopback to avoid a ~2 s IPv6 fallback on Windows.
    if args.target == "spring":
        api_base = os.getenv("RR_API_BASE_URL", "http://127.0.0.1:8080/api").rstrip("/")
        username = os.getenv("RR_BENCH_USERNAME")
        password = os.getenv("RR_BENCH_PASSWORD")
        if not username or not password:
            parser.error("Set RR_BENCH_USERNAME and RR_BENCH_PASSWORD to an Analyst account.")
        login = requests.post(f"{api_base}/auth/login", json={"username": username, "password": password}, timeout=timeout)
        login.raise_for_status()
        token = login.json()["token"]
        url = f"{api_base}/transactions"
        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        payload_factory = spring_payload
        expected_status = 201
        description = "Spring POST /api/transactions -> feature engineering -> FastAPI POST /score -> PostgreSQL persistence"
    else:
        url = os.getenv("RR_ML_URL", "http://127.0.0.1:8000/score")
        api_key = os.getenv("RR_ML_API_KEY")
        if not api_key:
            parser.error("Set RR_ML_API_KEY to the Compose ML_SERVICE_INTERNAL_KEY.")
        headers = {"X-Internal-Api-Key": api_key, "Content-Type": "application/json"}
        payload_factory = ml_payload
        expected_status = 200
        description = "FastAPI POST /score including XGBoost and SHAP; bypasses Spring and PostgreSQL"

    def send_one() -> tuple[float, int, str | None]:
        started = time.perf_counter()
        try:
            response = requests.post(url, json=payload_factory(), headers=headers, timeout=timeout)
            elapsed_ms = (time.perf_counter() - started) * 1000
            return elapsed_ms, response.status_code, None if response.status_code == expected_status else response.text[:300]
        except Exception as exc:  # Include transport failures in the report rather than hiding them.
            return (time.perf_counter() - started) * 1000, 0, str(exc)[:300]

    warmup_errors = []
    for _ in range(args.warmup):
        _, status, error = send_one()
        if error:
            warmup_errors.append({"status": status, "error": error})
    if warmup_errors:
        print(json.dumps({"warmup_failed": warmup_errors[:5], "warmup_error_count": len(warmup_errors)}, indent=2))
        raise SystemExit(2)

    latencies: list[float] = []
    failures: list[dict] = []
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        futures = [pool.submit(send_one) for _ in range(args.requests)]
        for future in as_completed(futures):
            latency, status, error = future.result()
            if error:
                failures.append({"status": status, "error": error})
            else:
                latencies.append(latency)
    elapsed_seconds = time.perf_counter() - started

    result = {
        "target": args.target,
        "path": "/api/transactions" if args.target == "spring" else "/score",
        "description": description,
        "warmup_requests_excluded": args.warmup,
        "measured_requests_requested": args.requests,
        "successful_requests": len(latencies),
        "failed_requests": len(failures),
        "concurrency": args.concurrency,
        "measurement_seconds": elapsed_seconds,
        "throughput_successful_rps": len(latencies) / elapsed_seconds if elapsed_seconds else None,
        "latency_ms_nearest_rank": {
            "p50": nearest_rank(latencies, 0.50),
            "p95": nearest_rank(latencies, 0.95),
            "p99": nearest_rank(latencies, 0.99),
        },
        "failures_sample": failures[:5],
        "conditions": "Record host CPU/RAM, Docker Desktop CPU/RAM allocation, model version, OS, and date with this output.",
    }
    print(json.dumps(result, indent=2))
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()

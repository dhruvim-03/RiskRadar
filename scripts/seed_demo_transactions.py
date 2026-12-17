#!/usr/bin/env python3
"""Send sampled ULB credit-card rows through RiskRadar's authenticated scoring API."""

import argparse
import csv
import os
import random
import sys
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests


def request_with_backoff(session, method, url, **kwargs):
    delays = (2, 4, 8, 16, 30, 30)
    last_error = None
    for attempt, delay in enumerate(delays, start=1):
        try:
            response = session.request(method, url, timeout=60, **kwargs)
            if response.status_code not in (502, 503, 504):
                return response
            last_error = f"HTTP {response.status_code}"
        except requests.RequestException as error:
            last_error = type(error).__name__
        if attempt < len(delays):
            print(f"Service not ready ({last_error}); retry {attempt}/{len(delays)-1} in {delay}s.")
            time.sleep(delay)
    raise RuntimeError(f"Service did not become available after retries ({last_error}).")


def load_samples(csv_path: Path, total_count: int, fraud_count: int):
    with csv_path.open("r", newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source)
        required_columns = {"Time", "Amount", "Class", *(f"V{index}" for index in range(1, 29))}
        if not reader.fieldnames or not required_columns.issubset(reader.fieldnames):
            raise ValueError("CSV must have ULB columns Time, Amount, Class, and V1 through V28.")
        rows = [row for row in reader]

    fraud_rows = [row for row in rows if int(float(row["Class"])) == 1]
    normal_rows = [row for row in rows if int(float(row["Class"])) == 0]
    normal_count = total_count - fraud_count
    if len(fraud_rows) < fraud_count or len(normal_rows) < normal_count:
        raise ValueError(
            f"Requested {fraud_count} fraud and {normal_count} non-fraud rows; "
            f"CSV contains {len(fraud_rows)} and {len(normal_rows)} respectively."
        )
    rng = random.Random(2026)
    selected = rng.sample(fraud_rows, fraud_count) + rng.sample(normal_rows, normal_count)
    return sorted(selected, key=lambda row: float(row["Time"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", required=True, type=Path, help="Path to ULB-format creditcard.csv")
    parser.add_argument("--count", type=int, default=200, help="Number of transactions to submit (default: 200)")
    parser.add_argument("--fraud-count", type=int, default=15, help="Fraud rows to include (default: 15)")
    args = parser.parse_args()

    base_url = os.environ.get("BASE_URL", "").rstrip("/")
    username = os.environ.get("API_USERNAME", "")
    password = os.environ.get("API_PASSWORD", "")
    missing = [name for name, value in (("BASE_URL", base_url), ("API_USERNAME", username), ("API_PASSWORD", password)) if not value]
    if missing:
        parser.error("Missing required environment variable(s): " + ", ".join(missing))
    if args.count < 1 or args.fraud_count < 0 or args.fraud_count > args.count:
        parser.error("Require --count >= 1 and 0 <= --fraud-count <= --count.")
    if not args.csv.is_file():
        parser.error(f"CSV file not found: {args.csv}")

    try:
        rows = load_samples(args.csv, args.count, args.fraud_count)
        session = requests.Session()
        login = request_with_backoff(session, "POST", f"{base_url}/api/auth/login", json={"username": username, "password": password})
        if not login.ok:
            raise RuntimeError(f"Login failed with HTTP {login.status_code}.")
        token = login.json().get("token")
        if not token:
            raise RuntimeError("Login response did not contain a token.")
        session.headers.update({"Authorization": f"Bearer {token}"})

        # Convert the ULB relative seconds into a recent, ordered stream. This
        # preserves the source time gaps while making the demo appear current.
        max_source_time = max(float(row["Time"]) for row in rows)
        now = datetime.now(timezone.utc)
        last_source_second_of_day = max_source_time % 86400
        target_latest = now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(seconds=last_source_second_of_day)
        if target_latest > now:
            target_latest -= timedelta(days=1)
        base_time = target_latest - timedelta(seconds=max_source_time)
        run_id = uuid.uuid4().hex[:8].upper()
        accounts = [f"DEMO-ACCOUNT-{index:03d}" for index in range(1, 51)]
        rng = random.Random(2026)
        completed = 0
        for index, row in enumerate(rows, start=1):
            amount = max(float(row["Amount"]), 0.01)
            elapsed = float(row["Time"])
            transaction_time = base_time + timedelta(seconds=elapsed)
            raw_features = {f"v{feature_index}": float(row[f"V{feature_index}"]) for feature_index in range(1, 29)}
            payload = {
                "transactionRef": f"TXN-{datetime.now(timezone.utc):%Y%m%d}-{run_id}-{index:06d}",
                "accountId": rng.choice(accounts),
                "amount": amount,
                "merchantCategory": "GENERAL",
                "transactionTime": transaction_time.isoformat(timespec="milliseconds").replace("+00:00", "Z"),
                "rawFeatures": raw_features,
            }
            response = request_with_backoff(session, "POST", f"{base_url}/api/transactions", json=payload)
            if not response.ok:
                raise RuntimeError(f"Scoring request {index} failed with HTTP {response.status_code}.")
            completed += 1
            if completed % 25 == 0 or completed == args.count:
                print(f"Submitted {completed}/{args.count} transactions.")
            time.sleep(0.1)
        print(f"Completed: {completed} transactions submitted through the scoring endpoint.")
    except (OSError, ValueError, RuntimeError, requests.RequestException) as error:
        print(f"Demo seed failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

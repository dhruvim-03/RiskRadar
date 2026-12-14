"""Reproduce RiskRadar's time-ordered model evaluation without overwriting artifacts."""

import argparse
import json
import os
from pathlib import Path
import sys

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    auc,
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
)
import xgboost as xgb

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml-service"))
from app.feature_engineering import FEATURE_NAMES, engineer_dataset_features
from training.train import generate_synthetic_ulb_dataset


def load_data(csv_arg: str | None) -> tuple[pd.DataFrame, str]:
    if csv_arg:
        path = Path(csv_arg).expanduser().resolve()
        return pd.read_csv(path), str(path)

    # Match train_pipeline's relative fallback search when invoked from repo root.
    candidates = [Path("data/creditcard.csv"), Path("../data/creditcard.csv"), Path("../../data/creditcard.csv")]
    found = next((path.resolve() for path in candidates if path.exists()), None)
    if found:
        return pd.read_csv(found), str(found)

    return generate_synthetic_ulb_dataset(n_samples=5000, fraud_rate=0.03), "synthetic fallback in ml-service/training/train.py"


def evaluate(name: str, y_true: np.ndarray, probabilities: np.ndarray, threshold: float) -> dict:
    precision_curve, recall_curve, _ = precision_recall_curve(y_true, probabilities)
    high = probabilities > threshold  # App rule is strictly greater than 0.70.
    tn, fp, fn, tp = confusion_matrix(y_true, high, labels=[0, 1]).ravel()
    tier_masks = {
        "LOW": probabilities < 0.30,
        "MEDIUM": (probabilities >= 0.30) & (probabilities <= 0.70),
        "HIGH": probabilities > 0.70,
    }
    total_fraud = int(np.sum(y_true == 1))
    tier_metrics = {}
    for tier, mask in tier_masks.items():
        tier_tp = int(np.sum(mask & (y_true == 1)))
        tier_rows = int(np.sum(mask))
        tier_metrics[tier] = {
            "rows": tier_rows,
            "precision": tier_tp / tier_rows if tier_rows else None,
            "recall": tier_tp / total_fraud if total_fraud else None,
        }
    return {
        "model": name,
        "average_precision": float(average_precision_score(y_true, probabilities)),
        "repo_pr_auc_trapezoid": float(auc(recall_curve, precision_curve)),
        "roc_auc": float(roc_auc_score(y_true, probabilities)),
        "high_threshold_rule": f"probability > {threshold}",
        "high_precision": float(precision_score(y_true, high, zero_division=0)),
        "high_recall": float(recall_score(y_true, high, zero_division=0)),
        "high_f1": float(f1_score(y_true, high, zero_division=0)),
        "high_confusion_matrix": {"TP": int(tp), "FP": int(fp), "TN": int(tn), "FN": int(fn)},
        "risk_tiers": tier_metrics,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", help="Optional exact dataset CSV path; if omitted, use train_pipeline's candidates/fallback.")
    parser.add_argument("--high-threshold", type=float, default=0.70)
    args = parser.parse_args()

    raw, source = load_data(args.csv)
    target = "Class" if "Class" in raw.columns else "is_fraud"
    featured = engineer_dataset_features(raw)
    split_idx = int(len(featured) * 0.8)
    X = featured[FEATURE_NAMES]
    y = featured[target].to_numpy()
    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_test = y[:split_idx], y[split_idx:]

    baseline = Pipeline([
        ("scaler", StandardScaler()),
        ("logistic_regression", LogisticRegression(max_iter=2000, random_state=42)),
    ])
    baseline.fit(X_train.fillna(0), y_train)
    baseline_prob = baseline.predict_proba(X_test.fillna(0))[:, 1]

    negatives = int(np.sum(y_train == 0))
    positives = max(1, int(np.sum(y_train == 1)))
    model = xgb.XGBClassifier(
        n_estimators=100,
        max_depth=5,
        learning_rate=0.08,
        scale_pos_weight=float(negatives / positives),
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        eval_metric="logloss",
    )
    model.fit(X_train, y_train)
    model_prob = model.predict_proba(X_test)[:, 1]

    xgb_metrics = evaluate("xgboost", y_test, model_prob, args.high_threshold)
    lr_metrics = evaluate("logistic_regression", y_test, baseline_prob, args.high_threshold)
    results = {
        "dataset": {
            "source": source,
            "rows": int(len(raw)),
            "fraud_rows": int(np.sum(raw[target].to_numpy() == 1)),
            "non_fraud_rows": int(np.sum(raw[target].to_numpy() == 0)),
            "fraud_rate_percent": float(100 * np.mean(raw[target].to_numpy() == 1)),
            "train_rows": int(len(y_train)),
            "validation_rows": 0,
            "test_rows": int(len(y_test)),
            "train_fraud_rows": int(np.sum(y_train == 1)),
            "test_fraud_rows": int(np.sum(y_test == 1)),
            "test_fraud_rate": float(np.mean(y_test == 1)),
            "test_fraud_rate_percent": float(100 * np.mean(y_test == 1)),
            "split": "feature engineering sorts by time; first floor(80%) train, remainder test; no validation split",
        },
        "threshold_note": "HIGH is probability > 0.70 in app/model_loader.py and backend TransactionService.computeRiskTier.",
        "metrics": [xgb_metrics, lr_metrics],
        "xgboost_minus_logistic_regression": {
            metric: xgb_metrics[metric] - lr_metrics[metric]
            for metric in ("average_precision", "repo_pr_auc_trapezoid", "roc_auc", "high_precision", "high_recall")
        },
        "conditions": "Fresh training on this dataset and split; XGBoost parameters copied from ml-service/training/train.py.",
    }
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()

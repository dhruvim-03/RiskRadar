import os
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app.model_loader import model_manager
from app.feature_engineering import engineer_dataset_features, FEATURE_NAMES
from sklearn.metrics import precision_recall_curve, auc

def test_model_quality_pr_auc_floor():
    """
    Evaluate the active model on the held-out tail of the real, time-ordered ULB CSV.
    """
    ml_service_dir = Path(__file__).resolve().parents[1]
    candidates = [
        Path("data/creditcard.csv"),
        Path("../data/creditcard.csv"),
        Path("../../data/creditcard.csv"),
        ml_service_dir / "data/creditcard.csv",
    ]
    csv_path = next((path.resolve() for path in candidates if path.is_file()), None)
    if csv_path is None:
        pytest.skip(
            "ULB creditcard.csv is not present; add it under data/creditcard.csv "
            "(or another train.py search path) to run this quality check."
        )

    # Ensure active model is loaded
    if model_manager.model is None:
        model_manager.load_active_model()

    df = pd.read_csv(csv_path)
    featured_df = engineer_dataset_features(df)
    target = "Class" if "Class" in featured_df.columns else "is_fraud"
    split_idx = int(len(featured_df) * 0.8)

    X_test = featured_df[FEATURE_NAMES].iloc[split_idx:]
    y_test = featured_df[target].values[split_idx:]

    probs = model_manager.model.predict_proba(X_test)[:, 1]
    precision, recall, _ = precision_recall_curve(y_test, probs)
    pr_auc = float(auc(recall, precision))

    print(f"\nHeld-out test set PR-AUC: {pr_auc:.4f}")
    assert pr_auc >= 0.70, f"Model quality regressed below acceptable floor: PR-AUC was {pr_auc:.4f}, expected >= 0.70"

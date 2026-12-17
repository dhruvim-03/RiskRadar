import os
import json
import logging
from typing import Dict, List, Any, Optional, Tuple
import joblib
import numpy as np
import pandas as pd
import shap

from .feature_engineering import FEATURE_NAMES

logger = logging.getLogger("model_loader")

class ModelManager:
    def __init__(self, models_dir: Optional[str] = None):
        default_models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
        self.models_dir = models_dir or default_models_dir
        self.active_version: str = os.getenv("ACTIVE_MODEL_VERSION", "v2")
        self.model = None
        self.explainer = None
        self.metadata: Dict[str, Any] = {}
        self.load_active_model()

    def load_active_model(self, version: Optional[str] = None):
        """Loads or reloads the active model and SHAP explainer into memory."""
        if version:
            self.active_version = version

        version_dir = os.path.join(self.models_dir, self.active_version)
        model_path = os.path.join(version_dir, "model.joblib")
        explainer_path = os.path.join(version_dir, "shap_explainer.pkl")
        meta_path = os.path.join(version_dir, "metadata.json")

        if os.path.exists(model_path) and os.path.exists(explainer_path):
            try:
                logger.info(f"Loading model and SHAP explainer from {version_dir}")
                self.model = joblib.load(model_path)
                self.explainer = joblib.load(explainer_path)
                if os.path.exists(meta_path):
                    with open(meta_path, "r") as f:
                        self.metadata = json.load(f)
                else:
                    self.metadata = {"version": self.active_version}
                logger.info(f"Model version {self.active_version} loaded successfully.")
                return
            except Exception as e:
                logger.error(f"Error loading model from {version_dir}: {e}", exc_info=True)

        logger.warning(f"Model artifact not found at {model_path}. An initial model training will be required or initialized.")
        self._initialize_bootstrap_model()

    def _initialize_bootstrap_model(self):
        """
        Creates and serializes a high-fidelity baseline XGBoost model & SHAP TreeExplainer
        if no artifacts are present yet, ensuring immediate out-of-the-box operation.
        """
        try:
            import xgboost as xgb
            logger.info("Generating bootstrap XGBoost model and SHAP explainer...")
            # Create synthetic representative dataset aligned with creditcard.csv properties
            np.random.seed(42)
            n_samples = 2000
            n_features = len(FEATURE_NAMES)
            X = np.random.randn(n_samples, n_features)
            # Imbalance: ~2% fraud
            y = np.zeros(n_samples, dtype=int)
            fraud_idx = np.random.choice(n_samples, size=40, replace=False)
            y[fraud_idx] = 1
            # Add signal on key features
            X[fraud_idx, 0] += 2.5   # amount_log
            X[fraud_idx, 2] += 3.0   # tx_count_last_1h
            X[fraud_idx, 6] -= 2.0   # v1

            model = xgb.XGBClassifier(
                n_estimators=50,
                max_depth=4,
                learning_rate=0.1,
                scale_pos_weight=20.0,
                random_state=42,
                eval_metric="logloss"
            )
            model.fit(X, y)

            # Fit TreeExplainer
            explainer = shap.TreeExplainer(model)

            # Serialize artifacts
            version_dir = os.path.join(self.models_dir, self.active_version)
            os.makedirs(version_dir, exist_ok=True)
            joblib.dump(model, os.path.join(version_dir, "model.joblib"))
            joblib.dump(explainer, os.path.join(version_dir, "shap_explainer.pkl"))

            self.metadata = {
                "version": self.active_version,
                "features": FEATURE_NAMES,
                "is_active": True,
                "evaluation_status": "NOT_EVALUATED",
                "metrics_note": "Synthetic bootstrap model; no held-out evaluation metrics are available.",
            }
            with open(os.path.join(version_dir, "metadata.json"), "w") as f:
                json.dump(self.metadata, f, indent=2)

            self.model = model
            self.explainer = explainer
            logger.info("Bootstrap model successfully initialized and saved.")
        except Exception as e:
            logger.error(f"Failed to create bootstrap model: {e}", exc_info=True)

    def predict_score_and_explain(self, feature_df: pd.DataFrame) -> Tuple[float, str, List[Dict[str, Any]]]:
        """
        Runs XGBoost inference and SHAP explainability on single row feature DataFrame.
        Returns: (fraud_probability, risk_tier, top_contributions)
        """
        if self.model is None or self.explainer is None:
            raise RuntimeError("Model or SHAP explainer is not loaded")

        # 1. Predict probability
        proba_arr = self.model.predict_proba(feature_df)
        prob = float(proba_arr[0, 1])

        # 2. Risk tier assignment
        if prob < 0.30:
            risk_tier = "LOW"
        elif prob <= 0.70:
            risk_tier = "MEDIUM"
        else:
            risk_tier = "HIGH"

        # 3. SHAP feature contributions
        shap_values = self.explainer.shap_values(feature_df)
        if isinstance(shap_values, list):
            sv = shap_values[1][0] if len(shap_values) > 1 else shap_values[0][0]
        elif len(shap_values.shape) == 2:
            sv = shap_values[0]
        else:
            sv = shap_values[0, :, 1] if shap_values.shape[-1] == 2 else shap_values[0, :]

        # Extract top 5 features sorted by absolute SHAP contribution
        row_vals = feature_df.iloc[0].to_dict()
        contributions = []
        for feat_name, shap_val in zip(FEATURE_NAMES, sv):
            contributions.append({
                "feature": feat_name,
                "value": round(float(row_vals.get(feat_name, 0.0)), 4),
                "contribution": round(float(shap_val), 4)
            })

        # Sort descending by absolute contribution
        contributions.sort(key=lambda x: abs(x["contribution"]), reverse=True)
        top_5 = contributions[:5]

        return prob, risk_tier, top_5

    def get_info(self) -> Dict[str, Any]:
        reference_path = os.path.join(self.models_dir, self.active_version, "reference_distribution.json")
        try:
            with open(reference_path, "r", encoding="utf-8") as reference_file:
                reference_distribution = json.load(reference_file)
        except (OSError, json.JSONDecodeError):
            reference_distribution = {}
        importances = getattr(self.model, "feature_importances_", None)
        model_features = self.metadata.get("features") or FEATURE_NAMES
        feature_importances = {
            name: float(value)
            for name, value in zip(model_features, importances if importances is not None else [])
        }
        return {
            "version": self.active_version,
            "pr_auc": self.metadata.get("pr_auc"),
            "precision": self.metadata.get("precision"),
            "recall": self.metadata.get("recall"),
            "features": model_features,
            "feature_importances": feature_importances,
            "reference_distribution": reference_distribution,
            "trained_at": self.metadata.get("trained_at"),
            "is_active": True
        }

# Global singleton
model_manager = ModelManager(os.getenv("MODEL_DIR"))

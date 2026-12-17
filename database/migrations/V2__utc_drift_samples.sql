-- Apply once to existing databases before deploying the matching backend.
-- Existing no-time-zone timestamp values are interpreted as UTC, matching the
-- Instant-based API and the application's original JDBC convention.
ALTER TABLE users ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC';
ALTER TABLE transactions ALTER COLUMN transaction_time TYPE TIMESTAMPTZ USING transaction_time AT TIME ZONE 'UTC';
ALTER TABLE transactions ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC';
ALTER TABLE model_versions ALTER COLUMN trained_at TYPE TIMESTAMPTZ USING trained_at AT TIME ZONE 'UTC';
ALTER TABLE fraud_scores ALTER COLUMN scored_at TYPE TIMESTAMPTZ USING scored_at AT TIME ZONE 'UTC';
ALTER TABLE drift_metrics ALTER COLUMN window_start TYPE TIMESTAMPTZ USING window_start AT TIME ZONE 'UTC';
ALTER TABLE drift_metrics ALTER COLUMN window_end TYPE TIMESTAMPTZ USING window_end AT TIME ZONE 'UTC';
ALTER TABLE drift_metrics ALTER COLUMN computed_at TYPE TIMESTAMPTZ USING computed_at AT TIME ZONE 'UTC';
ALTER TABLE drift_metrics ALTER COLUMN drift_score DROP NOT NULL;
ALTER TABLE drift_metrics ADD COLUMN IF NOT EXISTS sample_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drift_metrics ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE drift_metrics ADD COLUMN IF NOT EXISTS insufficient_data BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE drift_metrics ADD COLUMN IF NOT EXISTS psi_threshold NUMERIC(8,5) NOT NULL DEFAULT 0.20000;

-- Remove synthetic legacy camelCase feature history created by the old startup seeder.
DELETE FROM drift_metrics WHERE feature_name IN ('amountLog', 'txCountLast1h', 'txCountLast24h', 'avgAmountLast24h');
DELETE FROM drift_metrics
 WHERE feature_name = 'v1'
   AND drift_score IN (0.01000, 0.02000, 0.03000, 0.04000, 0.05000)
   AND window_end - window_start = INTERVAL '7 days';

-- Align fresh databases with the active v2 model artifact and its saved evaluation metadata.
UPDATE model_versions SET is_active = FALSE WHERE version <> 'v2';
INSERT INTO model_versions (version, trained_at, pr_auc, precision_at_threshold, recall_at_threshold, artifact_path, is_active)
VALUES ('v2', '2026-12-14 10:17:30.560002+00', 0.78062, 0.31892, 0.78667, 'ml-service/models/v2/model.joblib', TRUE)
ON CONFLICT (version) DO UPDATE SET
  trained_at = EXCLUDED.trained_at,
  pr_auc = EXCLUDED.pr_auc,
  precision_at_threshold = EXCLUDED.precision_at_threshold,
  recall_at_threshold = EXCLUDED.recall_at_threshold,
  artifact_path = EXCLUDED.artifact_path,
  is_active = TRUE;

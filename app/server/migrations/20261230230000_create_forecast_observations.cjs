// Additive migration. Existing predictions and observed prices are untouched.
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE forecast_observations (
      source_time_utc timestamptz NOT NULL,
      horizon_hours integer NOT NULL CHECK (horizon_hours IN (1, 3, 6, 12, 24)),
      issued_at timestamptz NOT NULL,
      target_time_utc timestamptz NOT NULL,
      predicted_price double precision NOT NULL,
      spike_probability double precision NOT NULL CHECK (spike_probability BETWEEN 0 AND 1),
      spike_prediction boolean NOT NULL,
      spike_threshold double precision,
      decision_threshold double precision CHECK (decision_threshold BETWEEN 0 AND 1),
      regression_version text,
      classification_version text,
      regression_model text,
      classification_model text,
      regression_kind text CHECK (regression_kind IN ('model', 'rule_reference')),
      classification_kind text CHECK (classification_kind IN ('model_probability', 'rule_reference')),
      forecast_input_price double precision,
      actual_lag_24h double precision,
      PRIMARY KEY (source_time_utc, horizon_hours),
      CHECK (source_time_utc <= issued_at AND issued_at < target_time_utc),
      CHECK (target_time_utc = source_time_utc + horizon_hours * interval '1 hour')
    );
    CREATE INDEX forecast_observations_issued_idx ON forecast_observations (issued_at);
  `);
};

exports.down = (pgm) => {
  pgm.dropTable("forecast_observations");
};

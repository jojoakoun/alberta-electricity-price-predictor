# System Architecture

WattWise separates data ingestion, feature engineering, training,
inference, persistence and presentation.

## Operational Flow

```mermaid
flowchart TD
    A["AESO"] --> B["Data ingestion"]
    B --> C["Live feature preparation"]
    C --> D["Active model registry"]
    D --> E["Prediction pipeline"]
    B --> F[("PostgreSQL")]
    E --> F
    F --> G["Express API"]
    G --> H["React frontend"]
    F --> I["Performance monitoring"]
    I --> G
```

## Responsibilities

- Data: retrieve and normalize market information.
- Features: prepare temporally aligned model inputs.
- Modeling: train and validate candidate models.
- Lifecycle: select, compare and promote reviewed candidates.
- Serving: load verified artifacts and perform inference.
- Worker: generate operational forecasts.
- Storage: persist data and forecast records.
- Backend: expose validated application responses.
- Frontend: present market information and model evidence.

## Database

Principal tables:

- hourly_prices
- prediction_runs
- predictions
- forecast_observations
- analytics_events

## Frontend

Market, Reliability and Learn are the primary pages.

Chart rendering is separated from page-level data fetching.
Shared presentation components maintain consistent price formatting.

## Integrity

Forecasts retain source-hour, target-time and model provenance.

Expired predictions cannot become new actionable forecasts.

Historical evaluation and prospective monitoring remain separate.

Different model versions must not be silently combined into a
single reliability score.

## Engineering Principles

KISS, DRY, YAGNI, separation of concerns, explicit responsibilities,
meaningful naming, reproducibility and behavior-focused testing.

Training and production inference remain separate.

The project retains necessary research modules rather than merging
unrelated responsibilities solely to reduce file count.

# REST API

All application endpoints use the /api/v1 prefix.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /health | Database health and latest forecast source |
| GET | /now | Current market conditions |
| GET | /today | Available future forecast horizons |
| GET | /market-history | Finalized historical prices |
| GET | /forecast-outcomes | Matched predictions and actual prices |
| GET | /forecast-reliability | Monitoring and model metrics |
| POST | /analytics/events | Anonymous application events |
| GET | /private/analytics | Protected analytics endpoint |

The private analytics endpoint requires its configured private key.

## Example Requests

    curl http://127.0.0.1:8000/api/v1/health
    curl http://127.0.0.1:8000/api/v1/now
    curl http://127.0.0.1:8000/api/v1/today
    curl http://127.0.0.1:8000/api/v1/market-history

Use the actual API port printed by the development launcher.

Forecast outcomes accept:

- horizon: 1, 3, 6, 12 or 24
- days: 7, 30 or 90

Example:

    /api/v1/forecast-outcomes?horizon=1&days=30

## Units and Dates

Modeling prices use CAD/MWh.

Consumer-facing prices may use cents/kWh.

1 CAD/MWh equals 0.1 cents/kWh.

Timestamps are transported in UTC and formatted for the Alberta market.

Source timestamps, issuance timestamps and target timestamps are distinct.

## Errors

Invalid inputs return structured client errors.

The frontend validates API responses and applies request timeouts.

Missing evidence is distinct from a zero-valued metric.

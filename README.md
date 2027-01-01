# WattWise

<p align="center">
  <img src="app/client/public/wattwise-mark.svg" alt="WattWise" width="90">
</p>

WattWise is an end-to-end machine learning application that forecasts
wholesale electricity prices in Alberta, Canada.

Developed by Joel-Hervé Akoun as an independent portfolio project.

## Application

| Page | Purpose |
| --- | --- |
| Now | Current market prices, trends and future forecasts |
| Reliability | Recorded forecasts compared with actual prices |
| Learn | Electricity market concepts and forecasting limitations |

The technical report includes historical evaluations, baselines,
classification thresholds, confusion matrices and live monitoring.

The application supports English and French, light and dark themes,
and responsive layouts.

## Machine Learning

WattWise supports five forecast horizons: 1, 3, 6, 12 and 24 hours.

- Regression estimates future wholesale prices.
- Classification estimates price-spike probabilities.
- Candidate models are evaluated before explicit activation.
- Historical testing remains separate from live monitoring.

## Architecture

```mermaid
flowchart TD
    A["AESO market data"] --> B["Python data pipeline"]
    B --> C["Feature engineering"]
    C --> D["Active ML models"]
    D --> E["Prediction worker"]
    E --> F[("PostgreSQL")]
    F --> G["Express REST API"]
    G --> H["React application"]
    F --> I["Performance monitoring"]
    I --> G
```

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Machine Learning | Python, pandas, NumPy, scikit-learn |
| Testing | pytest, Jest, Vitest |
| Automation | Make, Git |

## Project Structure

| Directory | Responsibility |
| --- | --- |
| app/client | React application |
| app/server | REST API and database migrations |
| src/electricity_predictor/data | AESO ingestion |
| src/electricity_predictor/features | Feature engineering |
| src/electricity_predictor/modeling | Training, selection and evaluation |
| src/electricity_predictor/serving | Model registry and inference |
| src/electricity_predictor/storage | Persistence |
| src/electricity_predictor/worker | Prediction automation |
| tests | Python automated tests |
| configs | Project configuration |
| make | Operational recipes |
| scripts | Supporting commands |
| notebooks | Exploratory research |
| docs | Technical documentation |

## Getting Started

Requirements:

- Python 3.14
- Node.js 22.22.3 or a supported compatible Node 22 version
- PostgreSQL
- AESO API subscription key
- Local PostgreSQL database named wattwise_v2

Create and activate the environment:

```bash
python3.14 -m venv .venv
source .venv/bin/activate
make setup
```

Create a private .env file using .env.example and supply the
local database connection and AESO credentials.

Apply migrations to the intended local database:

```bash
npm --prefix app/server run migrate
```

Restore reviewed model artifacts or prepare and review a candidate
before activating models.

Start the application:

```bash
make dev
```

The development supervisor starts the application and schedules
operational forecasts. Open the URL displayed in the terminal.

## Essential Commands

| Command | Purpose |
| --- | --- |
| make setup | Install dependencies |
| make dev | Start the application |
| make stop | Stop the WattWise development supervisor |
| make refresh | Synchronize data and generate predictions |
| make train | Refit and evaluate a candidate |
| make train MODE=full | Rebuild the training pipeline |
| make promote | Explicitly activate a reviewed candidate |
| make report | Read historical evaluation |
| make export-report | Export verified historical metrics |
| make test | Run automated verification |
| make build | Build the frontend |
| make status | Inspect project status |

Training never automatically activates an unreviewed candidate.

## Documentation

- [System architecture](docs/architecture.md)
- [Data and Machine Learning](docs/data-and-modeling.md)
- [REST API](docs/api.md)
- [Deployment requirements](docs/deployment.md)
- [Research methodology](docs/wattwise-v2-research.md)
- [Operational monitoring](docs/wattwise-v2-monitoring.md)

## Limitations

WattWise displays wholesale electricity prices, not household bills.

Forecasts are estimates and do not guarantee future electricity prices
or consumer savings.

Rare price spikes remain difficult to predict.

## Security

Never commit API keys, database credentials, private environment files,
generated datasets or serialized model artifacts.

Only trusted and verified model artifacts should be loaded.

## License

MIT.

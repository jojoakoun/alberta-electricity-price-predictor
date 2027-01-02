# WattWise deployment

## Production architecture

WattWise uses free-tier services:

- Cloudflare Workers Static Assets for the React application.
- Cloudflare Workers KV for public API snapshots.
- A separate KV namespace for private verified model releases.
- Neon PostgreSQL for operational data.
- GitHub Actions for hourly Python prediction and API publication.

The existing Express backend generates public API responses during
the scheduled workflow. It is not hosted continuously in production.

## Scheduled refresh

The workflow runs at minute 7 of each hour and can be started manually.
It downloads the checksum-verified model release, executes the existing
prediction pipeline and publishes the complete public API snapshot.

No automatic model training or model promotion is performed.

GitHub scheduling may be delayed. Public repository schedules may
be disabled after 60 days of inactivity.

Forecast target eligibility is recalculated at request time.
Expired targets cannot be selected as planning opportunities.
Snapshots older than two hours are rejected.

Historical evaluation evidence remains separate from operational
forecast monitoring.

## Secrets

Configure GitHub repository secrets:

- WATTWISE_DATABASE_URL
- WATTWISE_AESO_API_KEY
- WATTWISE_CF_TOKEN

Configure GitHub repository variables:

- WATTWISE_CF_ACCOUNT_ID
- WATTWISE_CF_MODELS_KV_ID
- WATTWISE_CF_PUBLIC_KV_ID
- WATTWISE_MODEL_KEY
- WATTWISE_MODEL_SHA256

Never commit secret values or private model archives.
Renew credentials before expiry and rotate exposed credentials.

## Local development

The existing local PostgreSQL, React and Express workflow is preserved.

    make setup
    make dev
    make refresh
    make test

## Release procedure

    npm ci
    npm --prefix app/client ci
    npm --prefix app/client run build
    node --test cloudflare/index.test.js
    npm run cloudflare:check

After CI succeeds, run the hourly refresh workflow manually.
Verify its published snapshot before deploying:

    npm run cloudflare:deploy

Then verify the public API, desktop and mobile application,
all forecast horizons and the reliability report.

## Production boundaries

The public worker does not access private model storage.
It does not retain visitor analytics or expose private analytics routes.

Cloudflare Containers are not enabled.
Previous Docker configurations remain in the repository for historical
and optional local use.

The production Python environment uses requirements-runtime.txt.
Research dependencies and testing tools remain local.

Wrangler is development tooling. Previously reported residual
dependency findings remain subject to compatible upstream updates.

Monitor all free-tier service quotas. Do not upgrade automatically.
Keep any previous deployment until the replacement is validated.

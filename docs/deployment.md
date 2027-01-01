# Deployment Requirements

The target platform is Cloudflare.

Deployment has not yet been completed or validated.

## Runtime Components

- Public web frontend and Express API.
- PostgreSQL database.
- Python prediction worker.
- Scheduled prediction execution.
- Verified active model artifacts.
- Secure environment configuration.

A static frontend alone cannot generate fresh predictions.

## Configuration

Required private configuration includes database credentials,
the AESO subscription key, private analytics configuration,
and model release settings when applicable.

See .env.example.

## Release Acceptance

1. Apply database migrations.
2. Install verified model artifacts.
3. Execute the prediction pipeline.
4. Confirm all five forecast horizons.
5. Verify API health and public routes.
6. Confirm scheduled prediction updates.
7. Verify responsive desktop and mobile layouts.
8. Review dependency security findings.
9. Publish the validated URL in the portfolio.

The previous WattWise hosting service must remain available until
its replacement is validated.

Provider-specific instructions will be added after the Cloudflare
deployment architecture has been implemented and verified.

## Production dependency scope

The Python worker installs `requirements-runtime.txt`.
Local development and research use `requirements.txt`, which
includes the same runtime dependencies plus visualization and
testing tools.

Matplotlib, Pillow and Pytest are not required by the production
prediction worker. The worker image includes the PostgreSQL
client library required by Psycopg.

The model release must be provisioned separately through the
verified release workflow. Model artifacts and environment
secrets are not committed to Git.

The Node dependency audit reports residual moderate findings
through the database migration tooling. No major dependency
downgrade is applied automatically. Production deployment
requires review of these findings and the migration execution
boundary.


## Cloudflare deployment

The application uses an on-demand web container and an hourly
prediction container. PostgreSQL is hosted externally.

Database credentials, the AESO API key and the model release
URL are configured as Cloudflare secrets.

Validate the configuration:

    npm ci
    npm run cloudflare:check

Deployment is an explicit operation:

    npm run cloudflare:deploy

GitHub Actions verifies the application without automatically
deploying it or executing protected final-test evaluations.


## Deployment tooling security

Wrangler is installed as a development-only dependency.
The deployment tooling audit reports residual high-severity
findings through Wrangler, Miniflare and ws.

These tools are excluded from both production application
containers. Their local development servers must not be
exposed publicly. The findings remain subject to review
and compatible upstream security updates.

A forced downgrade to an incompatible Wrangler version
is not used as an automatic remediation.

import { useSearchParams } from "react-router";
import { TechnicalReport } from "../components/reliability/TechnicalReport";
import "../styles/reliability.css";
import { ForecastSummary } from "../components/reliability/ForecastSummary";
import { useState } from "react";
import { Link } from "react-router";
import { PageHeading } from "../components/PageHeading";

import { Card } from "../components/Card";

import { useReliabilityQuery } from "../api/useReliabilityQuery";

import { copy } from "../copy";
import { getLanguage } from "../i18n/language";
import { formatNumber } from "../i18n/formatters";

function PublicForecastResults() {
  const fr = getLanguage() === "fr";
  const [horizon, setHorizon] = useState(1);

  const query = useReliabilityQuery();

  const row = query.isError ? null : query.data?.windows
    .find(window => window.days === 30)
    ?.horizons.find(item => item.horizonHours === horizon);

  const model = row?.regression.length === 1
    ? row.regression[0]
    : null;

  // Never combine model versions or label a small sample reliable.
  const enoughEvidence =
    model?.kind === "model" &&
    model.sufficient &&
    Number.isFinite(model.mae);

  return (
    <div className="product-page reliability-page mx-auto max-w-5xl">
      <PageHeading
        title={fr ? "Résultats des prévisions" : "Forecast results"}
        description={fr
          ? "Découvrez ce que WattWise avait prévu et ce qui est arrivé."
          : "See what WattWise predicted and what actually happened."}
      >
        <Link to="/" className="reliability-link">
          {fr ? "Retour aux prix" : "Back to prices"} →
        </Link>
      </PageHeading>

      <label className="consumer-field">
        <span>{fr
          ? "Combien de temps à l’avance ?"
          : "How far ahead was the prediction made?"}</span>

        <select
          className="consumer-control"
          value={horizon}
          onChange={event => setHorizon(Number(event.target.value))}
        >
          {[1, 3, 6, 12, 24].map(hours => (
            <option key={hours} value={hours}>
              {fr
                ? `${hours} h à l’avance`
                : `${hours} ${hours === 1 ? "hour" : "hours"} ahead`}
            </option>
          ))}
        </select>
      </label>

      <ForecastSummary horizon={horizon} />

      <Card className="consumer-forecast">
        <h2>{fr
          ? "Peut-on se fier aux prévisions ?"
          : "How reliable are the forecasts?"}</h2>

        {query.isPending ? (
          <p role="status">{copy.states.loading}</p>
        ) : !row ? (
          <p role="status">{fr
            ? "Le suivi est temporairement indisponible."
            : "Performance results are temporarily unavailable."}</p>
        ) : (
          <>
            {enoughEvidence ? (
              <>
                <small>{fr
                  ? "Écart absolu moyen du modèle"
                  : "Average absolute model error"}</small>

                <strong className="consumer-accuracy">
                  {formatNumber(model.mae * .1, 2)} ¢/kWh
                </strong>

                <small>{model.count} {fr
                  ? "prévisions du même modèle vérifiées"
                  : "checked forecasts from the same model"}</small>
              </>
            ) : (
              <>
                <strong>{fr ? "Suivi en temps réel en cours" : "Live monitoring in progress"}</strong>

                <p className="consumer-muted">{fr
                  ? "Les résultats des tests historiques sont disponibles dans le rapport technique. Davantage de prévisions vérifiées sont nécessaires pour évaluer les performances actuelles du modèle à cet horizon."
                  : "Historical test results are available in the technical report. More verified forecasts are needed to assess current model performance for this horizon."}</p>
              </>
            )}

            <p>{fr
              ? `${row.outcomes} prévisions vérifiées sur ${row.issued} (30 derniers jours).`
              : `${row.outcomes} of ${row.issued} forecasts checked in the last 30 days.`}</p>

            <small className="consumer-muted">{fr
              ? "Ce nombre indique la progression du suivi, pas un taux de précision."
              : "This count describes monitoring progress, not an accuracy score."}</small>
          </>
        )}

        <small className="consumer-muted">{fr
          ? "Les résultats passés ne garantissent pas les prévisions futures."
          : "Past results do not guarantee future forecasts."}</small>
      </Card>

      <Link to="?view=technical" className="reliability-link">
        {fr ? "Rapport technique" : "Technical report"} →
      </Link>
    </div>
  );
}

export function ReliabilityPage() {
  const [params] = useSearchParams();

  return params.get("view") === "technical"
    ? <TechnicalReport />
    : <PublicForecastResults />;
}

import { Link } from "react-router";

import { useForecastOutcomes } from "../../api/market-evidence";
import { getLanguage } from "../../i18n/language";
import {
  formatNumber,
  getAlbertaTimeZone,
} from "../../i18n/formatters";

import { copy } from "../../copy";
import { Card } from "../Card";

import "../../styles/reliability.css";

const WINDOW_DAYS = 30;

/** Display only genuine recorded forecasts with finalized outcomes. */
export function ForecastSummary({
  horizon = 1,
  showResultsLink = false,
}) {
  const fr = getLanguage() === "fr";
  const query = useForecastOutcomes(horizon, WINDOW_DAYS);

  const rows = [...(query.data?.observations ?? [])].sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)
  );

  const latest = rows[0];

  const price = value => formatNumber(value, 3);

  function formatDate(timestamp) {
    return new Intl.DateTimeFormat(
      fr ? "fr-CA" : "en-CA",
      {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: getAlbertaTimeZone(timestamp),
      },
    ).format(new Date(timestamp));
  }

  return (
    <Card className="consumer-forecast">
      <h2>{fr ? "Avions-nous vu juste ?" : "Were we right?"}</h2>

      <p className="consumer-muted">
        {fr
          ? "Comparons une ancienne prévision au prix réellement observé."
          : "See what we predicted and what actually happened."}
      </p>

      {query.isPending ? (
        <p role="status">{copy.states.loading}</p>
      ) : query.isError ? (
        <>
          <p role="alert">{fr
            ? "La comparaison est temporairement indisponible."
            : "The comparison is temporarily unavailable."}</p>

          <button
            className="consumer-control"
            type="button"
            onClick={() => query.refetch()}
          >
            {fr ? "Réessayer" : "Try again"}
          </button>
        </>
      ) : !latest ? (
        <p role="status">{fr
          ? "Aucune comparaison disponible pour le moment."
          : "No completed comparison is available yet."}</p>
      ) : (
        <>
          <small className="consumer-muted">
            {formatDate(latest.timestamp)} · {fr
              ? `Prévision à ${horizon} h`
              : `${horizon}-hour forecast`}
          </small>

          <div className="consumer-prices">
            <div>
              <small>{fr ? "Nous avions prédit" : "We predicted"}</small>
              <strong>{price(latest.predictedCents)}</strong>
              <small>¢/kWh</small>
            </div>

            <div>
              <small>{fr ? "Prix réel" : "Actual price"}</small>
              <strong>{price(latest.actualCents)}</strong>
              <small>¢/kWh</small>
            </div>
          </div>

          <p className="consumer-difference">
            {fr ? "Écart : " : "Difference: "}
            {price(Math.abs(latest.predictedCents - latest.actualCents))}
            {" "}¢/kWh
          </p>

          <small className="consumer-muted">
            {fr
              ? "Une seule comparaison ne suffit pas pour juger la fiabilité globale."
              : "One comparison does not establish overall reliability."}
          </small>
        </>
      )}

      {showResultsLink && (
        <Link to="/reliability" className="reliability-link">
          {fr ? "Voir les résultats" : "View forecast results"} →
        </Link>
      )}
    </Card>
  );
}

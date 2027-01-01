import { useForecastOutcomes } from "../../api/market-evidence";
import { copy } from "../../copy";
import { formatNumber } from "../../i18n/formatters";
import { getLanguage } from "../../i18n/language";
import { getAlbertaTimeZone } from "../../i18n/formatters";

function formatDate(value) {
  return new Intl.DateTimeFormat(
    getLanguage() === "fr" ? "fr-CA" : "en-CA",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: getAlbertaTimeZone(value),
    },
  ).format(new Date(value));
}

export function OutcomeEvidence({ horizon, days }) {
  const t = copy.marketScreen;
  const query = useForecastOutcomes(horizon, days);
const fr = getLanguage() === "fr";

  const rows = [...(query.data?.observations ?? [])].sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)
  );

  const latest = rows[0];
  const price = value => `${formatNumber(value, 3)} ¢/kWh`;

  return (
    <section className="outcome-summary">
      <h3>{fr
        ? "Dernière prévision vérifiée"
        : "Latest checked forecast"
      }</h3>

      {query.isPending ? <p>{copy.states.loading}</p> :
        query.isError ? <p role="alert">{t.unavailable}</p> :
        !latest ? <p role="status">{t.emptyOutcomes}</p> : <>

          <small>{formatDate(latest.timestamp)}</small>

          <div className="outcome-grid">
            <div>
              <small>{t.predicted}</small>
              <strong>{price(latest.predictedCents)}</strong>
            </div>

            <div>
              <small>{t.actual}</small>
              <strong>{price(latest.actualCents)}</strong>
            </div>

            <div>
              <small>{fr ? "Écart" : "Difference"}</small>
              <strong>
                {price(Math.abs(latest.predictedCents - latest.actualCents))}
              </strong>
            </div>
          </div>

          <details className="reliability-details">
            <summary>{fr
              ? "Voir les comparaisons"
              : "View recorded comparisons"
            }</summary>

            <div className="market-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t.time}</th>
                    <th>{t.predicted}</th>
                    <th>{t.actual}</th>
                    <th>{t.error}</th>
                    <th>{t.version}</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row, index) => (
                    <tr key={`${row.timestamp}-${row.version}-${index}`}>
                      <td>{formatDate(row.timestamp)}</td>
                      <td>{price(row.predictedCents)}</td>
                      <td>{price(row.actualCents)}</td>
                      <td>{price(Math.abs(row.predictedCents - row.actualCents))}</td>
                      <td>{row.version ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>}
    </section>
  );


}

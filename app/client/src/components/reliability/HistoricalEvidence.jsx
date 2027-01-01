
import { Card } from "../Card";
import { ConfusionMatrix } from "./ConfusionMatrix";
import { formatMetric as metric } from "./format-metric";
import { getLanguage } from "../../i18n/language";
import { formatNumber } from "../../i18n/formatters";
import evidence from "../../data/historical-evaluation.json";

function modelLabel(value, fr) {
  return ({
    champion: fr ? "Champion historique" : "Historical champion",
    challenger: "Challenger",
    observed_persistence: fr ? "Persistance à J-1" : "Observed persistence (24h lag)",
    aeso_forecast_persistence: fr ? "Persistance AESO" : "AESO persistence",
  })[value] ?? value;
}

export function HistoricalEvidence({ horizonHours = 1 }) {
  const fr = getLanguage() === "fr";

  const regression = evidence.regression.filter(
    (row) => row.horizon === horizonHours
  );

  const classification = evidence.classification.filter(
    (row) => row.horizon === horizonHours
  );

  const validErrors = regression
    .map((row) => row.mae)
    .filter(Number.isFinite);

  const maxError = Math.max(1, ...validErrors);

  return (
    <div className="technical-stack">
      <Card className="reliability-section">
        <h2>{fr ? "Évaluation historique protégée" : "Protected historical evaluation"}</h2>
        <p>{fr
          ? "Ces résultats concernent les modèles évalués historiquement. Ils ne représentent pas nécessairement les modèles actifs actuellement."
          : "These results concern historically evaluated models. They do not necessarily represent the currently active models."}
        </p>

        <div className="reliability-counts">
          <div>
            <p>{fr ? "Observations de test" : "Test observations"}</p>
            <strong>{formatNumber(evidence.testRows, 0)}</strong>
          </div>
          <div>
            <p>{fr ? "Horizon sélectionné" : "Selected horizon"}</p>
            <strong>+{horizonHours} h</strong>
          </div>
        </div>

        <p>{evidence.testStart} — {evidence.testEnd} UTC</p>
      </Card>

      <Card className="reliability-section">
        <h2>{fr ? "Régression — prévision des prix" : "Regression — price forecasting"}</h2>
        <p>{fr
          ? "Une erreur moyenne plus faible indique des estimations historiquement plus proches des prix réels."
          : "Lower mean absolute error indicates historically closer price estimates."}
        </p>

        {regression.map((row) => (
          <div className="technical-bar-row" key={row.model}>
            <span>{modelLabel(row.model, fr)}</span>

            {Number.isFinite(row.mae) && (
              <meter
                min={0}
                max={maxError}
                value={row.mae}
                aria-label={`${modelLabel(row.model, fr)} MAE`}
              />
            )}

            <strong>{metric(row.mae, 0.1)} ¢/kWh</strong>
          </div>
        ))}

        <p>{fr
          ? "Les références utilisent le prix observé 24 heures auparavant ou la prévision AESO disponible à l'origine."
          : "The baselines use the observed price 24 hours earlier or the AESO forecast available at the source hour."}
        </p>

        <div className="market-table-scroll">
          <table>
            <thead>
              <tr>
                <th>{fr ? "Modèle" : "Model"}</th>
                <th>MAE (¢/kWh)</th>
                <th>RMSE (¢/kWh)</th>
              </tr>
            </thead>
            <tbody>
              {regression.map((row) => (
                <tr key={row.model}>
                  <td>{modelLabel(row.model, fr)}</td>
                  <td>{metric(row.mae, 0.1)}</td>
                  <td>{metric(row.rmse, 0.1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p>{fr
          ? "MAE : erreur absolue moyenne. RMSE : pénalise davantage les grandes erreurs."
          : "MAE: average absolute error. RMSE: gives greater weight to large errors."}
        </p>
      </Card>

      <Card className="reliability-section">
        <h2>{fr ? "Classification — détection des pics" : "Classification — price-spike detection"}</h2>

        <p>{fr
          ? "Les scores mesurent la capacité à détecter les véritables pics de prix. Un score faible indique une limite du modèle."
          : "These scores measure the ability to detect real price spikes. Low scores reveal model limitations."}
        </p>

        <div className="market-table-scroll">
          <table>
            <thead>
              <tr>
                <th>{fr ? "Modèle" : "Model"}</th>
                <th>Average Precision</th>
                <th>Precision</th>
                <th>Recall</th>
                <th>F1</th>
                <th>Brier</th>
                <th>Decision threshold</th>
              </tr>
            </thead>

            <tbody>
              {classification.map((row) => (
                <tr key={row.model}>
                  <td>{modelLabel(row.model, fr)}</td>
                  <td>{metric(row.average_precision, 1, 3)}</td>
                  <td>{metric(row.precision, 100, 1)}{Number.isFinite(row.precision) ? "%" : ""}</td>
                  <td>{metric(row.recall, 100, 1)}{Number.isFinite(row.recall) ? "%" : ""}</td>
                  <td>{metric(row.f1)}</td>
                  <td>{metric(row.brier)}</td>
                  <td>{Number.isFinite(row.decision_threshold)
                    ? `${metric(row.decision_threshold, 100, 1)}%`
                    : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="technical-explanation">
          <h3>Spike threshold</h3>
          <strong>
            {metric(evidence.spikeThreshold, 0.1, 3)} ¢/kWh
          </strong>
          <p>{fr
            ? "Seuil historique définissant un pic de prix réel."
            : "Historical price threshold defining an actual spike."}
          </p>
        </div>

        <p>{fr
          ? "Les baselines de classification sont des scores de classement, pas des probabilités calibrées. Seule Average Precision est applicable dans cette évaluation."
          : "Classification baselines are ranking scores, not calibrated probabilities. Only Average Precision applies to these baselines in this evaluation."}
        </p>

        <h3>{fr ? "Matrices de confusion" : "Confusion matrices"}</h3>

        <div className="technical-grid">
          {classification
            .filter(row => ["champion", "challenger"].includes(row.model))
            .map(row => (
              <ConfusionMatrix
                key={row.model}
                title={modelLabel(row.model, fr)}
                tp={row.true_positives}
                fp={row.false_positives}
                fn={row.false_negatives}
                tn={row.true_negatives}
              />
            ))}
        </div>

        {classification.filter((row) => Number.isFinite(row.f1))
          .map((row) => (
            <div className="technical-bar-row" key={row.model}>
              <span>{modelLabel(row.model, fr)} — F1</span>
              <meter min={0} max={1} value={row.f1}
                aria-label={`${modelLabel(row.model, fr)} F1`} />
              <strong>{metric(row.f1)}</strong>
            </div>
          ))
        }

        <p>{fr
          ? "Precision : proportion d’alertes correctes. Recall : proportion de pics détectés. F1 : équilibre des deux. Brier : erreur des probabilités."
          : "Precision: correct alerts. Recall: detected spikes. F1: balances both. Brier: probability prediction error."}
        </p>

        <small>{fr
          ? "Un tiret indique une métrique absente ou non définie dans le rapport."
          : "A dash identifies a metric that is missing or undefined in the saved report."}
        </small>
      </Card>
    </div>
  );
}

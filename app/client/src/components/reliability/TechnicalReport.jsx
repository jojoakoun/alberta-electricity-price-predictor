import { useState } from "react";
import { Link } from "react-router";
import { Card } from "../Card";
import { PageHeading } from "../PageHeading";
import { HistoricalEvidence } from "./HistoricalEvidence";
import { ModelEvidence } from "./ModelEvidence";
import { ConfusionMatrix } from "./ConfusionMatrix";
import { DriftEvidence } from "./DriftEvidence";
import { OutcomeEvidence } from "./OutcomeEvidence";
import { useReliabilityQuery } from "../../api/useReliabilityQuery";
import { getLanguage } from "../../i18n/language";

const HORIZONS = [1, 3, 6, 12, 24];
const PERIODS = [7, 30, 90];

function HistoricalMethod({ fr }) {
  return (
    <Card className="reliability-section">
      <h2>{fr ? "Données et méthodologie" : "Data and methodology"}</h2>

      <div className="technical-grid">
        <article>
          <h3>AESO</h3>
          <p>{fr
            ? "Prix horaires historiques et informations récentes du marché albertain."
            : "Historical hourly prices and recent Alberta market information."}
          </p>
        </article>

        <article>
          <h3>{fr ? "Variables explicatives" : "Model features"}</h3>
          <p>{fr
            ? "Variables temporelles, prix retardés et statistiques mobiles."
            : "Calendar features, lagged prices and rolling statistics."}
          </p>
        </article>

        <article>
          <h3>Train / Validation / Test</h3>
          <p>{fr
            ? "Séparation chronologique et test protégé pour limiter les fuites temporelles."
            : "Chronological splits and protected testing help prevent temporal leakage."}
          </p>
        </article>
      </div>

      <h3>{fr ? "Architecture des modèles" : "Model architecture"}</h3>

      <div className="technical-grid">
        <article>
          <h4>Regression</h4>
          <p>{fr
            ? "Estimation du prix futur pour cinq horizons."
            : "Future price estimation across five horizons."}
          </p>
        </article>
        <article>
          <h4>Classification</h4>
          <p>{fr
            ? "Estimation de la probabilité d’un pic de prix pour cinq horizons."
            : "Price-spike probability estimation across five horizons."}
          </p>
        </article>
      </div>

      <p>{fr
        ? "Les algorithmes et versions réellement enregistrés sont détaillés dans le suivi live."
        : "Algorithms and versions actually recorded are listed in the live monitoring section."}
      </p>
    </Card>
  );
}

function ThresholdGuide({ fr }) {
  return (
    <Card className="reliability-section">
      <h2>{fr ? "Comprendre les seuils de classification" : "Understanding classification thresholds"}</h2>

      <div className="technical-grid">
        <article>
          <h3>Spike threshold</h3>
          <p>{fr
            ? "Prix au-dessus duquel un événement réel est considéré comme un pic."
            : "The price above which an observed event is classified as a spike."}
          </p>
        </article>
        <article>
          <h3>Decision threshold</h3>
          <p>{fr
            ? "Probabilité minimale nécessaire pour déclencher une alerte."
            : "The minimum predicted probability required to trigger a spike alert."}
          </p>
        </article>
      </div>

      <p>{fr
        ? "Les valeurs réelles des seuils sont associées à chaque modèle et à chaque version. Elles ne doivent pas être modifiées à partir de quelques observations live."
        : "Actual threshold values belong to each model and version. They should not be changed using only a few live observations."}
      </p>
    </Card>
  );
}

function DriftGuide({ fr }) {
  return (
    <div className="technical-grid">
      <article>
        <h3>Data drift</h3>
        <p>{fr
          ? "Changement de distribution des données d’entrée. Le PSI est descriptif."
          : "A change in input distributions. PSI provides descriptive evidence."}
        </p>
      </article>

      <article>
        <h3>Performance drift</h3>
        <p>{fr
          ? "Évolution des erreurs du même modèle au cours du temps."
          : "Changes in the same model’s prediction errors over time."}
        </p>
      </article>

      <article>
        <h3>Concept drift</h3>
        <p>{fr
          ? "Changement de la relation entre entrées et résultats. Le PSI seul ne le démontre pas."
          : "A changing relationship between inputs and outcomes. PSI alone does not establish it."}
        </p>
      </article>
    </div>
  );
}

export function TechnicalReport() {
  const fr = getLanguage() === "fr";
  const query = useReliabilityQuery();
  const [horizon, setHorizon] = useState(1);
  const [days, setDays] = useState(30);

  const report = query.data;
  const window = report?.windows.find((item) => item.days === days);
  const selected = window?.horizons.find(
    (item) => item.horizonHours === horizon
  );

  return (
    <main className="product-page reliability-page technical-stack">
      <PageHeading
        title={fr ? "Rapport technique" : "Technical report"}
        description={fr
          ? "Méthodologie, modèles, résultats historiques et suivi opérationnel."
          : "Methodology, models, historical evaluation and operational monitoring."}
      >
        <Link to="/reliability">
          {fr ? "Fiabilité" : "Reliability"} →
        </Link>
      </PageHeading>

      <HistoricalMethod fr={fr} />

      <Card className="reliability-section">
        <h2>{fr ? "Horizon d’analyse" : "Evaluation horizon"}</h2>

        <div className="reliability-selector"
          role="group" aria-label={fr ? "Horizon" : "Forecast horizon"}>
          {HORIZONS.map((value) => (
            <button key={value}
              type="button"
              aria-pressed={horizon === value}
              onClick={() => setHorizon(value)}>
              +{value} h
            </button>
          ))}
        </div>
      </Card>

      <HistoricalEvidence horizonHours={horizon} />

      <ThresholdGuide fr={fr} />

      <Card className="reliability-section">
        <h2>{fr ? "Suivi opérationnel en temps réel" : "Live operational monitoring"}</h2>

        <p>{fr
          ? "Ces résultats proviennent uniquement des prévisions réellement enregistrées avant leur heure cible."
          : "These results come only from real forecasts recorded before their target time."}
        </p>

        <div className="reliability-selector"
          role="group" aria-label={fr ? "Période" : "Reporting period"}>
          {PERIODS.map((value) => (
            <button key={value}
              type="button"
              aria-pressed={days === value}
              onClick={() => setDays(value)}>
              {value} {fr ? "jours" : "days"}
            </button>
          ))}
        </div>

        <button type="button"
          disabled={query.isFetching}
          onClick={() => query.refetch()}>
          {fr ? "Actualiser le suivi" : "Refresh monitoring"}
        </button>

        {query.isPending && (
          <p role="status">{fr ? "Chargement…" : "Loading…"}</p>
        )}

        {query.isError && (
          <p role="alert">{fr
            ? "Le suivi live est indisponible. L’évaluation historique reste accessible."
            : "Live monitoring is unavailable. Historical evaluation remains accessible."}
          </p>
        )}

        {selected && (
          <>
            <div className="reliability-counts">
              <div>
                <p>{fr ? "Enregistrées" : "Recorded"}</p>
                <strong>{selected.issued}</strong>
              </div>
              <div>
                <p>{fr ? "Vérifiées" : "Verified"}</p>
                <strong>{selected.outcomes}</strong>
              </div>
              <div>
                <p>{fr ? "En attente" : "Pending"}</p>
                <strong>{selected.issued - selected.outcomes}</strong>
              </div>
            </div>

            <p>{fr
              ? "Les prévisions sont évaluées lorsque le prix réel devient disponible."
              : "Forecasts are evaluated once actual prices become available."}
            </p>
            {selected.outcomes === 0 && (
              <p role="status" className="technical-explanation">
                {fr
                  ? "Aucune prévision vérifiée pour cet horizon et cette période."
                  : "There are no verified forecasts for this horizon and period."}
              </p>
            )}

          </>
        )}
      </Card>

      {selected && (
        <>
          <ModelEvidence horizon={selected} />

          <Card className="reliability-section">
            <h2>{fr ? "Disponibilité des métriques" : "Metric availability"}</h2>

            <p>{fr
              ? `Le suivi exige ${report.minimumOutcomes} observations évaluées par modèle et au moins ${report.minimumEvents} événements de chaque classe pour une conclusion suffisamment étayée.`
              : `Monitoring requires ${report.minimumOutcomes} evaluated outcomes per model and at least ${report.minimumEvents} events from each class for sufficiently supported classification conclusions.`}
            </p>

            {selected.classification.map((group) => (
              <article className="technical-explanation"
                key={JSON.stringify([group.version, group.model, group.decisionThreshold])}>
                <h3>{group.model}</h3>

                <p>{fr ? "Pics observés" : "Observed spikes"}: {group.events}</p>

                {group.events === 0 && (
                  <p>{fr
                    ? "Aucun pic réel observé. Le Recall ne peut pas être calculé. Precision et F1 peuvent également être indéfinis."
                    : "No actual spikes observed. Recall is undefined. Precision and F1 may also be undefined."}
                  </p>
                )}

                {!group.sufficient && (
                  <p>{fr
                    ? "Résultats préliminaires : ne pas conclure à la qualité du modèle sur cet échantillon."
                    : "Preliminary results: do not infer model quality from this limited sample."}
                  </p>
                )}

                <ConfusionMatrix
                  title={fr ? "Matrice opérationnelle" : "Live confusion matrix"}
                  tp={group.tp}
                  fp={group.fp}
                  tn={group.tn}
                  fn={group.fn}
                />
              </article>
            ))}
          </Card>

          <OutcomeEvidence horizon={horizon} days={days} />
        </>
      )}

      <Card className="reliability-section">
        <h2>Drift monitoring</h2>
        <DriftGuide fr={fr} />
      </Card>

      {report && (
        <DriftEvidence drift={report.drift} horizonHours={horizon} />
      )}

      <Card className="reliability-section">
        <h2>{fr ? "Cycle de vie des modèles" : "Model lifecycle"}</h2>
        <p>{fr
          ? "Les candidats sont comparés aux modèles de référence avant une promotion contrôlée. Un changement de distribution ne déclenche pas automatiquement une promotion."
          : "Candidates are compared against reference models before controlled promotion. Distribution changes do not automatically trigger promotion."}
        </p>
      </Card>
    </main>
  );
}

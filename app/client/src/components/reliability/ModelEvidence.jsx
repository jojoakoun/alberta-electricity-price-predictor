import { copy } from "../../copy";
import { formatNumber } from "../../i18n/formatters";
import { Card } from "../Card";

export function formatMetric(value, scale = 1, digits = 2) {
  return Number.isFinite(value) ? formatNumber(value * scale, digits) : "—";
}

function Metric({ label, value }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function ModelGroup({ group, task }) {
  const t = copy.reliability;
  const regression = task === "regression";
  const reference = group.kind === "rule_reference";
  return (
    <article className="reliability-model">
      <div className="reliability-model-header">
        <div>
          <h3>{group.model}</h3>
          <p className="reliability-version">{group.version}</p>
        </div>
        <span className="reliability-tag">{reference ? t.reference : t.model}</span>
      </div>
      <p className="reliability-support">
        {formatNumber(group.count, 0)} {t.verified.toLowerCase()} · {group.sufficient ? t.sufficient : t.preliminary}
      </p>
      <dl className="reliability-metrics">
        {regression ? (
          <>
            <Metric label={t.averageError} value={formatMetric(group.mae, 0.1)} />
            <Metric label={t.rmse} value={formatMetric(group.rmse, 0.1)} />
            <Metric label={t.bias} value={formatMetric(group.bias, 0.1)} />
          </>
        ) : (
          <>
            <Metric label={t.spikes} value={formatNumber(group.events, 0)} />
            <Metric label={t.precision} value={formatMetric(group.precision, 100, 1) + (group.precision === null ? "" : "%")} />
            <Metric label={t.recall} value={formatMetric(group.recall, 100, 1) + (group.recall === null ? "" : "%")} />
            <Metric label={t.f1} value={formatMetric(group.f1)} />
            <Metric label={t.brier} value={formatMetric(group.brier, 1, 4)} />
            <Metric label={t.spikeThreshold} value={formatMetric(group.spikeThreshold, 0.1)} />
            <Metric label={t.decisionThreshold} value={formatMetric(group.decisionThreshold, 100, 1) + (group.decisionThreshold === null ? "" : "%")} />
          </>
        )}
      </dl>
    </article>
  );
}

export function ModelEvidence({ horizon }) {
  const t = copy.reliability;
  return (
    <Card className="reliability-section">
      <h2>{t.modelResults} · +{horizon.horizonHours} h</h2>
      <p>{t.separateLineages}</p>
      {["regression", "classification"].map((task) => (
        <section key={task} className="reliability-task">
          <h3>{t[task]}</h3>
          {horizon[task].length === 0 ? <p>{t.noModelEvidence}</p> :
            horizon[task].map((group) => (
              <ModelGroup key={JSON.stringify([group.model, group.version, group.kind, group.spikeThreshold, group.decisionThreshold])}
                group={group} task={task} />
            ))}
        </section>
      ))}
    </Card>
  );
}

import { copy } from "../../copy";
import { formatNumber } from "../../i18n/formatters";
import { Card } from "../Card";
import { formatMetric } from "./ModelEvidence";

export function DriftEvidence({ drift, horizonHours }) {
  const t = copy.reliability;
  const comparison = drift.byHorizon.find((row) => row.horizonHours === horizonHours);
  const shifts = [
    { ...drift.marketPrice, label: t.marketPrice },
    ...drift.features.map((item) => ({ ...item, label: t.features[item.feature] })),
  ];
  return (
    <Card className="reliability-section">
      <details className="reliability-details">
        <summary>{t.technicalTitle}</summary>
        <p>{t.driftDescription}</p>
        <div className="reliability-shift-grid">
          {shifts.map((shift) => (
            <article className="reliability-model" key={shift.label}>
              <h3>{shift.label}</h3>
              <p className="reliability-shift-value">PSI {shift.sufficient ? formatMetric(shift.psi, 1, 3) : "—"}</p>
              <p>{formatNumber(shift.currentCount, 0)} / {formatNumber(shift.referenceCount, 0)} {t.currentReference}</p>
              {!shift.sufficient && <p>{t.notEnough}</p>}
            </article>
          ))}
        </div>
        <h3>{t.performanceChange} · +{horizonHours} h</h3>
        <p>{t.performanceDescription}</p>
        {["regression", "classification"].map((task) => (
          <div key={task} className="reliability-task">
            <h4>{t[task]}</h4>
            {comparison[task].length === 0 && <p>{t.noModelEvidence}</p>}
            {comparison[task].map((group) => (
              <div className="reliability-change" key={JSON.stringify([group.version, group.model, group.kind, group.spikeThreshold, group.decisionThreshold])}>
                <span>{group.model} · {group.version}</span>
                <strong>{task === "regression" ? formatMetric(group.maeChange, 0.1) + (group.maeChange === null ? "" : " ¢/kWh") : formatMetric(group.brierChange, 1, 4)}</strong>
                <small>{formatNumber(group.current.count, 0)} / {formatNumber(group.previous.count, 0)} {t.currentReference}</small>
              </div>
            ))}
          </div>
        ))}
        <p>{t.conceptLimit}</p>
      </details>
    </Card>
  );
}

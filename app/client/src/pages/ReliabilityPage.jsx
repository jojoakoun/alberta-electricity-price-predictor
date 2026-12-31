import "../styles/reliability.css";
import { useState } from "react";
import { Link } from "react-router";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { ModelEvidence } from "../components/reliability/ModelEvidence";
import { DriftEvidence } from "../components/reliability/DriftEvidence";
import { useReliabilityQuery } from "../api/useReliabilityQuery";
import { RELIABILITY_WINDOWS } from "../api/reliability-contract";
import { copy } from "../copy";
import { getLanguage } from "../i18n/language";
import { formatNumber } from "../i18n/formatters";

function Selector({ label, values, selected, setSelected, unit }) {
  return (
    <div className="reliability-selector" role="group" aria-label={label}>
      {values.map((value) => (
        <button key={value} type="button" aria-pressed={selected === value}
          onClick={() => setSelected(value)}>
          {value} {unit}
        </button>
      ))}
    </div>
  );
}

function EvidenceCount({ label, value }) {
  return <div><p>{label}</p><strong>{formatNumber(value, 0)}</strong></div>;
}

function formatReportDate(value) {
  return new Intl.DateTimeFormat(getLanguage() === "fr" ? "fr-CA" : "en-CA", {
    dateStyle: "medium", timeStyle: "short", timeZone: "America/Edmonton",
  }).format(new Date(value));
}

export function ReliabilityPage() {
  const t = copy.reliability;
  const query = useReliabilityQuery();
  const [days, setDays] = useState(30);
  const [horizonHours, setHorizonHours] = useState(1);
  const report = query.data;
  const selectedWindow = report?.windows.find((item) => item.days === days);
  const horizon = selectedWindow?.horizons.find((item) => item.horizonHours === horizonHours);
  return (
    <div className="product-page reliability-page mx-auto max-w-5xl">
      <header className="product-hero product-hero-compact">
        <h1 className="product-page-title">{t.title}</h1>
        <p className="product-hero-description">{t.description}</p>
        <Link to="/today" className="reliability-link">{copy.navigation.today} →</Link>
      </header>
      {query.isPending ? <Card aria-live="polite">{copy.states.loading}</Card> :
        query.isError ? (
          <Card className="reliability-section" role="status">
            <h2>{t.unavailable}</h2>
            <p>{t.unavailableDescription}</p>
            <Button onClick={() => query.refetch()} disabled={query.isFetching}>{copy.states.retry}</Button>
          </Card>
        ) : (
          <>
            <div className="reliability-toolbar">
              <span>{t.asOf}: {formatReportDate(report.asOf)} · {t.albertaTime}</span>
              <Button variant="ghost" onClick={() => query.refetch()} disabled={query.isFetching}>{t.refresh}</Button>
            </div>
            <Card className="reliability-section">
              <h2>{t.coverageTitle}</h2>
              <Selector label={t.period} values={RELIABILITY_WINDOWS} selected={days} setSelected={setDays} unit={t.days} />
              <div className="reliability-counts" aria-live="polite">
                <EvidenceCount label={t.issued} value={selectedWindow.horizons.reduce((a, h) => a + h.issued, 0)} />
                <EvidenceCount label={t.verified} value={selectedWindow.horizons.reduce((a, h) => a + h.outcomes, 0)} />
                <EvidenceCount label={t.awaiting} value={selectedWindow.horizons.reduce((a, h) => a + h.issued - h.outcomes, 0)} />
              </div>
              <p>{t.countNote}</p>
              {selectedWindow.horizons.every((item) => item.outcomes === 0) &&
                <p className="reliability-notice" role="status">{t.noEvidence}</p>}
              <h3>{t.horizon}</h3>
              <div className="reliability-horizon-grid" role="group" aria-label={t.horizon}>
                {selectedWindow.horizons.map((item) => (
                  <button type="button" className="reliability-horizon" key={item.horizonHours}
                    aria-pressed={horizonHours === item.horizonHours}
                    onClick={() => setHorizonHours(item.horizonHours)}>
                    <span>+{item.horizonHours} h</span>
                    <strong>{formatNumber(item.outcomes, 0)} / {formatNumber(item.issued, 0)}</strong>
                    <small>{t.verifiedIssued}</small>
                  </button>
                ))}
              </div>
              <p>{t.supportNote} {formatNumber(report.minimumOutcomes, 0)} · {t.eventSupport} {formatNumber(report.minimumEvents, 0)}</p>
            </Card>
            <ModelEvidence horizon={horizon} />
            <DriftEvidence drift={report.drift} horizonHours={horizonHours} />
            <p className="reliability-disclaimer">{t.finalNote}</p>
          </>
        )}
    </div>
  );
}

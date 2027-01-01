import { useState } from "react";
import { copy } from "../../copy";
import { getLanguage } from "../../i18n/language";
import { formatNumber, formatAlbertaTime } from "../../i18n/formatters";
import { HOUR_MS as HOUR, marketDate, kindLabel } from "./market-format";
import { MarketPrice } from "./MarketPrice";

/** Real timestamps determine horizontal position; gaps are never interpolated. */

export function TrendPanel({
  title, points, start, end, future = false, scale,
}) {
  const fr = getLanguage() === "fr";
  const t = copy.marketScreen;
  const [selectedKey, setSelectedKey] = useState(null);

  const sorted = points.filter(point =>
    Date.parse(point.timestamp) >= start &&
    Date.parse(point.timestamp) <= end &&
    Number.isFinite(point.priceCents)
  ).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

  const key = point => `${point.timestamp}|${point.kind}`;

  // Preserve the selected timestamp across data refreshes.
  const selected = sorted.find(point => key(point) === selectedKey) ??
    (future
      ? sorted.find(point => point.kind === "model_forecast") ?? sorted[0]
      : sorted.at(-1));

  const index = sorted.indexOf(selected);
  const [min, max] = scale;

  const x = time => 57 + (Date.parse(time) - start) / (end - start) * 342;
  const y = price => 170 - (price - min) / (max - min) * 148;

  const steps = [0, .25, .5, .75, 1];

  return (
    <div className="trend-panel">
      <h3>{title}</h3>

      {!selected ? <p role="status">{t.unavailable}</p> : <>
        <div className="trend-inspector" aria-live="polite">
          <div>
            <small>{kindLabel(selected.kind)}</small>
            <strong><MarketPrice value={selected.priceCents} /></strong>
          </div>
          <div>
            <small>{marketDate(selected.timestamp)}</small>
            <small>{fr ? "Heure de l’Alberta" : "Alberta time"}</small>
          </div>
        </div>

        <div className="trend-scroll">
          <svg viewBox="0 0 420 207" role="group" aria-label={title}>
            {steps.map(step => (
              <g key={step}>
                <line
                  x1="57" x2="399"
                  y1={22 + step * 148}
                  y2={22 + step * 148}
                  className="trend-grid-line"
                />
                <text
                  x="51" y={26 + step * 148}
                  textAnchor="end"
                  className="trend-axis"
                >
                  {formatNumber(max - step * (max - min), 2)}
                </text>
              </g>
            ))}

            {sorted.slice(1).map((point, index) => {
              const previous = sorted[index];

              // Never fabricate observations across missing hours.
              if (!future &&
                Date.parse(point.timestamp) -
                Date.parse(previous.timestamp) !== HOUR
              ) return null;

              // Keep different forecast sources separate.
              if (future && (
                previous.kind !== "model_forecast" ||
                point.kind !== "model_forecast"
              )) return null;

              return <line
                key={key(point)}
                x1={x(previous.timestamp)}
                y1={y(previous.priceCents)}
                x2={x(point.timestamp)}
                y2={y(point.priceCents)}
                className={
                  future ? "trend-future-line" : "trend-observed-line"
                }
              />;
            })}

            <line
              x1={x(selected.timestamp)}
              x2={x(selected.timestamp)}
              y1="22" y2="170"
              className="trend-cursor"
            />

            {sorted.map(point => {
              const active = key(point) === key(selected);

              const label =
                `${marketDate(point.timestamp)} · ` +
                `${formatNumber(point.priceCents, 3)} ¢/kWh · ` +
                kindLabel(point.kind);

              const colour = ({
                actual: "trend-observed-point",
                forecast: "trend-aeso-point",
                model_forecast: "trend-model-point",
                persistence_reference: "trend-reference-point",
              })[point.kind] ?? "trend-unknown-point";

              return (
                <g
                  key={key(point)}
                  role="button"
                  tabIndex={0}
                  aria-label={label}
                  aria-pressed={active}
                  className="trend-select-point"
                  onClick={() => setSelectedKey(key(point))}
                  onPointerEnter={event => {
                    if (event.pointerType === "mouse") {
                      setSelectedKey(key(point));
                    }
                  }}
                  onKeyDown={event => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedKey(key(point));
                    }
                  }}
                >
                  <circle
                    cx={x(point.timestamp)}
                    cy={y(point.priceCents)}
                    r="8"
                    className="trend-hit"
                  />
                  {active && (
                    <circle
                      cx={x(point.timestamp)}
                      cy={y(point.priceCents)}
                      r={future ? 12 : 9}
                      className="trend-selection-ring"
                      aria-hidden="true"
                    />
                  )}
                  <circle
                    cx={x(point.timestamp)}
                    cy={y(point.priceCents)}
                    r={active ? (future ? 8 : 6) : (future ? 6 : 3.5)}
                    className={colour}
                  />
                </g>
              );
            })}

            {[0, .5, 1].map(step => (
              <text
                key={step}
                x={57 + step * 342}
                y="190"
                textAnchor={
                  step === 0 ? "start" :
                  step === 1 ? "end" : "middle"
                }
                className="trend-axis"
              >
                {formatAlbertaTime(start + step * (end - start))}
              </text>
            ))}
          </svg>
        </div>

        <div className="trend-controls">
          <button
            type="button"
            disabled={index === 0}
            aria-label={fr ? "Point précédent" : "Previous point"}
            onClick={() => setSelectedKey(key(sorted[index - 1]))}
          >
            ←
          </button>

          <small>
            {index + 1} / {sorted.length} · {
              fr ? "Sélectionnez un point" : "Select a point"
            }
          </small>

          <button
            type="button"
            disabled={index === sorted.length - 1}
            aria-label={fr ? "Point suivant" : "Next point"}
            onClick={() => setSelectedKey(key(sorted[index + 1]))}
          >
            →
          </button>
        </div>
      </>}

      <small className="trend-caption">
        {marketDate(start)} — {marketDate(end)}
      </small>
    </div>
  );
}

/** Use a common price scale for both periods. */
function priceScale(points) {
  const values = points.map(p => p.priceCents).filter(Number.isFinite);

  if (!values.length) return [0, 1];

  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max((max - min) * .12, .15);

  return [min - padding, max + padding];
}

export function MarketChart({
  observations, forecasts, viewedAt, current, historyError, historyPending,
}) {
  const t = copy.marketScreen;
  const french = getLanguage() === "fr";
  const hour = Math.floor(viewedAt / HOUR) * HOUR;

  const [period, setPeriod] = useState("future");
  const actuals = observations.map((row) => ({ ...row, kind: "actual" }));

  const futurePoints = forecasts.map((row) => ({
    timestamp: row.targetTimeUtc,
    priceCents: row.priceCents,
    kind: row.forecastKind,
  }));

  // A current AESO estimate is not a finalized observation.
  if (current && Date.parse(current.price.sourceAtUtc) === hour &&
    ["actual", "forecast"].includes(current.price.kind)) {
    futurePoints.push({
      timestamp: current.price.sourceAtUtc,
      priceCents: current.price.value,
      kind: current.price.kind,
    });
  }

  const scale = priceScale([
    ...actuals.filter(point =>
      Date.parse(point.timestamp) >= hour - 24 * HOUR &&
      Date.parse(point.timestamp) <= hour
    ),
    ...futurePoints.filter(point =>
      Date.parse(point.timestamp) >= hour &&
      Date.parse(point.timestamp) <= hour + 24 * HOUR
    ),
  ]);

  const visible = period === "past" ? actuals : futurePoints;
  const kinds = [...new Set(visible.map(point => point.kind))];

  const legendClass = {
    actual: "actual-dot",
    forecast: "aeso-dot",
    model_forecast: "forecast-dot",
    persistence_reference: "reference-dot",
  };

  return (
    <section className="market-panel">
      <h2>{french ? "Évolution du marché" : "Electricity price trends"}</h2>

      <div
        className="trend-tabs"
        role="group"
        aria-label={french ? "Période du graphique" : "Chart period"}
      >
        {[
          ["past", french ? "Dernières 24 h" : "Past 24 hours"],
          ["future", french ? "Prochaines 24 h" : "Next 24 hours"],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {period === "past" && historyError ? (
        <p role="alert">{french
          ? "Impossible de charger les prix historiques."
          : "Historical prices could not be loaded."
        }</p>
      ) : period === "past" && historyPending ? (
        <p>{copy.states.loading}</p>
      ) : (
        <TrendPanel
          key={period}
          title={period === "past"
            ? (french ? "Prix réels" : "Actual electricity prices")
            : (french ? "Prix estimés" : "Estimated electricity prices")}
          points={visible}
          start={period === "past" ? hour - 24 * HOUR : hour}
          end={period === "past" ? hour : hour + 24 * HOUR}
          future={period === "future"}
          scale={scale}
        />
      )}

      <div className="market-legend">
        {kinds.map(kind => (
          <span key={kind}>
            <i className={legendClass[kind] ?? "point-unknown"} />
            {kindLabel(kind)}
          </span>
        ))}
      </div>

      <p className="trend-caption">{french
        ? "Même échelle (¢/kWh) pour les deux périodes. Les pointillés relient uniquement les prévisions du modèle disponibles."
        : "Both periods use the same scale (¢/kWh). Dashed lines connect available model forecasts only, not additional hourly estimates."
      }</p>

      {observations.length > 0 && (
        <details className="market-data-details">
          <summary>{t.table}</summary>
          <div className="market-table-scroll">
            <table>
              <thead><tr><th>{t.time}</th><th>{t.price}</th></tr></thead>
              <tbody>
                {observations.map((row) => (
                  <tr key={row.timestamp}>
                    <td>{marketDate(row.timestamp)}</td>
                    <td><MarketPrice value={row.priceCents} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}

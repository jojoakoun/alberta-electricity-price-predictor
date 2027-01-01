import { MarketChart } from "../components/market/MarketChart";
import { MarketPrice } from "../components/market/MarketPrice";
import { HOUR_MS as HOUR, marketDate, kindLabel } from "../components/market/market-format";
import "../styles/market-dashboard.css";
import { ForecastSummary } from "../components/reliability/ForecastSummary";

import { RefreshCw, ArrowUpRight, Activity } from "lucide-react";
import { Link } from "react-router";
import { useNowQuery } from "../api/useNowQuery";
import { useTodayQuery } from "../api/useTodayQuery";
import { useMarketHistory } from "../api/market-evidence";
import { usePageAnalytics } from "../analytics/usePageAnalytics";
import { getActionableForecasts } from "../domain/today";
import { copy } from "../copy";

const HORIZONS = [1, 3, 6, 12, 24];

export function MarketPage() {
  usePageAnalytics("now");

  const t = copy.marketScreen;
  const now = useNowQuery();
  const outlook = useTodayQuery();
  const history = useMarketHistory();
  const viewedAt = outlook.viewedAt ?? Date.now();

  const current = now.isError ? null : now.data;
  const marketHistory = history.isError ? null : history.data;
  const forecastData = outlook.isError ? null : outlook.data;

  const forecasts = forecastData
    ? getActionableForecasts(
      forecastData.forecasts,
      forecastData.currentPriceSourceAtUtc ?? forecastData.generatedAt,
      viewedAt,
    )
    : [];

  const currentHour = Math.floor(viewedAt / HOUR) * HOUR;
  const currentPriceIsOld = current &&
    Date.parse(current.price.sourceAtUtc) < currentHour;

  const staleForecast = forecastData &&
    (forecastData.stale || Date.parse(forecastData.generatedAt) < currentHour);

  function reload() {
    void now.refetch();
    void outlook.refetch();
    void history.refetch();
  }

  return (
    <div className="product-page market-dashboard">
      <header className="market-heading">
        <div>
          <h1>{t.title}</h1>
          <p>{t.description}</p>
        </div>
        <button className="market-reload" onClick={reload}
          disabled={now.isFetching || outlook.isFetching || history.isFetching}>
          <RefreshCw size={17} aria-hidden="true" />{t.reload}
        </button>
      </header>

      <section className="market-overview">
        <div className="market-main-price">
          <div className="market-current-label">
            <Activity size={20} aria-hidden="true" />{t.current}
          </div>
          <strong><MarketPrice value={current?.price.value} /></strong>
          <p>{current ? kindLabel(current.price.kind) :
            now.isPending ? copy.states.loading : t.unavailable}</p>
          <small>{t.updated}: {marketDate(current?.price.sourceAtUtc)}</small>
          {currentPriceIsOld && <p className="market-warning">{copy.freshness.observedPrice.low.title}</p>}
        </div>

        <div className="market-summary">
          <div>
            <p>{t.reference}</p>
            <strong><MarketPrice value={marketHistory?.reference.medianCents} /></strong>
            <small>{t.referencePeriod}</small>
            <small>{marketHistory?.reference.samples ?? "—"} {t.samples}</small>
          </div>
          <div>
            <p>{t.available}</p>
            <strong>{outlook.isPending ? "—" : `${forecasts.length}/5`}</strong>
            <small>{t.sourceHour}: {marketDate(forecastData?.generatedAt)}</small>
            {staleForecast && <p className="market-warning">{copy.freshness.forecasts.low.title}</p>}
          </div>
        </div>
      </section>

      <MarketChart
        observations={marketHistory?.observations ?? []}
        forecasts={forecasts}
        viewedAt={viewedAt}
        current={current}
        historyError={history.isError}
        historyPending={history.isPending}
      />

      <section id="forecast" className="market-panel">
        <h2>{t.forecastTitle}</h2>
        <p>{t.forecastDescription}</p>

        <div className="market-horizons">
          {HORIZONS.map((horizon) => {
            const forecast = forecasts.find((row) => row.horizonHours === horizon);

            return (
              <article className="market-horizon" key={horizon}>
                <span className="market-horizon-label">+{horizon} h</span>
                <strong><MarketPrice value={forecast?.priceCents} /></strong>
                <span>{forecast ? marketDate(forecast.targetTimeUtc) : t.unavailable}</span>
                {forecast && <small>{kindLabel(forecast.forecastKind)}</small>}
              </article>
            );
          })}
        </div>
      </section>


      <ForecastSummary horizon={1} showResultsLink />

      <div className="market-bottom">
        <p>{t.note}</p>

        <Link to="/learn">{t.learnMore}<ArrowUpRight size={16} /></Link>
      </div>
    </div>
  );
}

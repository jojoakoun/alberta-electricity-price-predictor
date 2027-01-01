import { formatNumber } from "../../i18n/formatters";

export function MarketPrice({ value }) {
  return Number.isFinite(value)
    ? <>{formatNumber(value, 3)} <small>¢/kWh</small></>
    : "—";
}

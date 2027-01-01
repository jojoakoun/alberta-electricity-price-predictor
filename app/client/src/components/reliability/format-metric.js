import { formatNumber } from "../../i18n/formatters";

export function formatMetric(value, scale = 1, digits = 2) {
  return Number.isFinite(value) ? formatNumber(value * scale, digits) : "—";
}

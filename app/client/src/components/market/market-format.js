import { copy } from "../../copy";
import { getLanguage } from "../../i18n/language";
import { getAlbertaTimeZone } from "../../i18n/formatters";

export const HOUR_MS = 3600000;

export function marketDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(
    getLanguage() === "fr" ? "fr-CA" : "en-CA",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: getAlbertaTimeZone(value),
    },
  ).format(new Date(value));
}

export function kindLabel(kind) {
  const t = copy.marketScreen;
  return ({
    actual: t.actual,
    forecast: t.estimate,
    fallback_actual: t.fallback,
    model_forecast: t.forecast,
    persistence_reference: t.referenceForecast,
  })[kind] ?? t.unknownForecast;
}

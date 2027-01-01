import { useQuery } from "@tanstack/react-query";
import { getJson } from "./client";

const validTime = (value) =>
  typeof value === "string" && Number.isFinite(Date.parse(value));

export function validateMarketHistory(data) {
  if (
    !validTime(data?.asOf) ||
    !Array.isArray(data.observations) ||
    !data.observations.every((row) =>
      validTime(row.timestamp) && Number.isFinite(row.priceCents)
    ) ||
    !Number.isInteger(data.reference?.samples) ||
    data.reference.samples < 0 ||
    !(data.reference.medianCents === null ||
      Number.isFinite(data.reference.medianCents))
  ) throw new Error("Invalid market history response.");

  return data;
}

export function validateOutcomes(data) {
  if (
    !Array.isArray(data?.observations) ||
    !data.observations.every((row) =>
      validTime(row.timestamp) &&
      Number.isFinite(row.predictedCents) &&
      Number.isFinite(row.actualCents)
    )
  ) throw new Error("Invalid forecast outcomes response.");

  return data;
}

export function useMarketHistory() {
  return useQuery({
    queryKey: ["market-history"],
    queryFn: ({ signal }) =>
      getJson("/api/v1/market-history", signal, validateMarketHistory),
  });
}

export function useForecastOutcomes(horizon, days) {
  return useQuery({
    queryKey: ["forecast-outcomes", horizon, days],
    queryFn: ({ signal }) => getJson(
      `/api/v1/forecast-outcomes?horizon=${horizon}&days=${days}`,
      signal,
      validateOutcomes,
    ),
  });
}

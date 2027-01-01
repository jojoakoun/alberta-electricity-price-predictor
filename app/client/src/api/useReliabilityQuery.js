import { useQuery } from "@tanstack/react-query";
import { getJson } from "./client";
import { validateReliabilityResponse } from "./reliability-contract";

export function fetchReliability(signal) {
  return getJson("/api/v1/forecast-reliability", signal, validateReliabilityResponse);
}

export function useReliabilityQuery() {
  return useQuery({
    queryKey: ["forecast-reliability"],
    queryFn: ({ signal }) => fetchReliability(signal),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}

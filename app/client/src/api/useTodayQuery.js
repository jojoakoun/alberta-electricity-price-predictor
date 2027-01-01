import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { fetchToday } from "./today";

export const todayQueryKey = Object.freeze(["today"]);

export function useTodayQuery() {
  // Expire forecast targets between API requests.
  const [viewedAt, setViewedAt] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(
      () => setViewedAt(Date.now()),
      30_000,
    );

    return () => clearInterval(timer);
  }, []);

  const query = useQuery({
    queryKey: todayQueryKey,
    queryFn: ({ signal }) => fetchToday(signal),
  });
  return { ...query, viewedAt };
}

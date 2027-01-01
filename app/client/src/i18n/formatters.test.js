import { expect, test } from "vitest";
import { getAlbertaTimeZone } from "./formatters";

test("preserves historical DST and permanent Alberta Time", () => {
  const cases = [
    ["2025-12-31T12:00:00Z", "05:00"],
    ["2025-07-01T12:00:00Z", "06:00"],
    ["2026-11-01T07:59:00Z", "01:59"],
    ["2026-11-01T08:00:00Z", "02:00"],
    ["2026-12-31T12:00:00Z", "06:00"],
  ];

  for (const [value, expected] of cases) {
    const actual = new Intl.DateTimeFormat("en-GB", {
      timeZone: getAlbertaTimeZone(value),
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value));

    expect(actual).toBe(expected);
  }
});

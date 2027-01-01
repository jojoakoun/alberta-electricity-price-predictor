import { afterEach, expect, test, vi } from "vitest";
import { getJson } from "./client";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("a stalled request is aborted instead of loading forever", async () => {
  vi.useFakeTimers();

  vi.spyOn(globalThis, "fetch").mockImplementation(
    (_, { signal }) =>
      new Promise((_, reject) => {
        signal.addEventListener(
          "abort",
          () => reject(new Error("Aborted")),
          { once: true },
        );
      }),
  );

  const assertion = expect(
    getJson("/api/v1/now", undefined, (data) => data),
  ).rejects.toThrow("Aborted");

  await vi.advanceTimersByTimeAsync(10000);

  await assertion;
});

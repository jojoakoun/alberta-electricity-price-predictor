import { describe, expect, test } from "vitest";
import { validateReliabilityResponse } from "./reliability-contract";
import { emptyReliabilityReport, exampleReliabilityReport } from "../test/reliability-fixture";

describe("reliability response contract", () => {
  test("accepts a genuinely empty report", () => {
    const report = emptyReliabilityReport();
    expect(validateReliabilityResponse(report)).toBe(report);
  });

  test("accepts preliminary model evidence without inventing metrics", () => {
    const report = exampleReliabilityReport();
    expect(validateReliabilityResponse(report)).toBe(report);
  });

  test("rejects duplicate or missing horizons and invalid counts", () => {
    const report = emptyReliabilityReport();
    report.windows[0].horizons[0].horizonHours = 3;
    expect(() => validateReliabilityResponse(report)).toThrow(TypeError);
    const invalid = exampleReliabilityReport();
    invalid.windows[0].horizons[0].outcomes = 10;
    expect(() => validateReliabilityResponse(invalid)).toThrow(TypeError);
  });

  test("rejects nonnumeric errors and unapproved model promotion", () => {
    const report = exampleReliabilityReport();
    report.windows[0].horizons[0].regression[0].mae = "20";
    expect(() => validateReliabilityResponse(report)).toThrow(TypeError);
    const invalid = emptyReliabilityReport();
    invalid.drift.automaticPromotion = true;
    expect(() => validateReliabilityResponse(invalid)).toThrow(TypeError);
  });
});

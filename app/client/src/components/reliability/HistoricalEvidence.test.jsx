import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";

import { setLanguage } from "../../i18n/language";
import evidence from "../../data/historical-evaluation.json";
import { HistoricalEvidence } from "./HistoricalEvidence";

describe("Historical evaluation", () => {
  beforeEach(() => setLanguage("en"));

  test.each([1, 3, 6, 12, 24])(
    "reports complete evidence for horizon %ih",
    horizon => {
      render(<HistoricalEvidence horizonHours={horizon} />);

      expect(
        screen.getByText("Average Precision")
      ).toBeInTheDocument();

      expect(
        screen.getByRole("heading", { name: "Confusion matrices" })
      ).toBeInTheDocument();

      const classification = evidence.classification.filter(
        row => row.horizon === horizon
      );

      const regression = evidence.regression.filter(
        row => row.horizon === horizon
      );

      expect(regression).toHaveLength(4);
      expect(classification).toHaveLength(4);

      for (const row of classification.filter(
        item => ["champion", "challenger"].includes(item.model)
      )) {
        expect(
          row.true_positives +
          row.false_positives +
          row.false_negatives +
          row.true_negatives
        ).toBe(evidence.testRows);

        expect(row.decision_threshold).toBeGreaterThanOrEqual(0);
        expect(row.decision_threshold).toBeLessThanOrEqual(1);
      }

      expect(screen.getAllByText("TP")).toHaveLength(2);
      expect(screen.getAllByText("FN")).toHaveLength(2);
    }
  );

  test("keeps uncalibrated baseline metrics undefined", () => {
    const baselines = evidence.classification.filter(
      row => row.model.includes("persistence")
    );

    expect(baselines).toHaveLength(10);

    for (const row of baselines) {
      expect(row.average_precision).not.toBeNull();
      expect(row.brier).toBeNull();
      expect(row.decision_threshold).toBeNull();
    }
  });
});

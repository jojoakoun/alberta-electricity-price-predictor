
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { setLanguage } from "../i18n/language";
import {
  emptyReliabilityReport,
  exampleReliabilityReport,
} from "../test/reliability-fixture";
import { useReliabilityQuery } from "../api/useReliabilityQuery";
import { ReliabilityPage } from "./ReliabilityPage";

vi.mock("../api/useReliabilityQuery", () => ({
  useReliabilityQuery: vi.fn(),
}));

vi.mock("../components/reliability/OutcomeEvidence", () => ({
  OutcomeEvidence: () => null,
}));

vi.mock("../components/reliability/HistoricalEvidence", () => ({
  HistoricalEvidence: () => null,
}));

function renderReport(query) {
  useReliabilityQuery.mockReturnValue({
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    ...query,
  });

  return render(
    <MemoryRouter initialEntries={["/reliability?view=technical"]}>
      <ReliabilityPage />
    </MemoryRouter>
  );
}

describe("Technical report", () => {
  beforeEach(() => setLanguage("en"));

  test("identifies empty live monitoring evidence", () => {
    renderReport({ data: emptyReliabilityReport() });

    expect(screen.getByRole("heading", {
      name: "Technical report",
    })).toBeInTheDocument();

    expect(screen.getByText(
      /There are no verified forecasts/
    )).toBeInTheDocument();

    expect(screen.queryByText(
      "Average error (¢/kWh)",
      { exact: true }
    )).not.toBeInTheDocument();
  });

  test("displays model evidence and changes the selected horizon", async () => {
    const user = userEvent.setup();

    renderReport({ data: exampleReliabilityReport() });

    expect(screen.getByText("ridge")).toBeInTheDocument();

    // The fixture MAE of 20 CAD/MWh equals 2 cents/kWh.
    expect(screen.getByText("2.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", {
      name: "7 days",
    }));

    expect(screen.getByRole("button", {
      name: "7 days",
    })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", {
      name: "+3 h",
    }));

    expect(screen.getByRole("button", {
      name: "+3 h",
    })).toHaveAttribute("aria-pressed", "true");

    expect(screen.queryByText("ridge")).not.toBeInTheDocument();

    expect(screen.getByText(
      /There are no verified forecasts/
    )).toBeInTheDocument();
  });

  test("reports live monitoring errors without inventing metrics", () => {
    renderReport({ isError: true });

    expect(screen.getByText(
      /Live monitoring is unavailable/
    )).toBeInTheDocument();

    expect(screen.queryByText(
      "Average error (¢/kWh)",
      { exact: true }
    )).not.toBeInTheDocument();
  });

  test("renders the French technical empty state", () => {
    setLanguage("fr");

    renderReport({ data: emptyReliabilityReport() });

    expect(screen.getByRole("heading", {
      name: "Rapport technique",
    })).toBeInTheDocument();

    expect(screen.getByText(
      /Aucune prévision vérifiée/
    )).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { setLanguage } from "../i18n/language";
import { emptyReliabilityReport, exampleReliabilityReport } from "../test/reliability-fixture";
import { useReliabilityQuery } from "../api/useReliabilityQuery";
import { ReliabilityPage } from "./ReliabilityPage";

vi.mock("../api/useReliabilityQuery", () => ({ useReliabilityQuery: vi.fn() }));

function renderReport(query) {
  useReliabilityQuery.mockReturnValue({ isPending: false, isError: false, isFetching: false, refetch: vi.fn(), ...query });
  return render(<MemoryRouter><ReliabilityPage /></MemoryRouter>);
}

describe("Forecast reliability", () => {
  beforeEach(() => setLanguage("en"));

  test("shows genuine empty evidence without an accuracy figure", () => {
    renderReport({ data: emptyReliabilityReport() });
    expect(screen.getByRole("heading", { name: "Can I trust the forecasts?" })).toBeInTheDocument();
    expect(screen.getByText(/There are no verified forecasts/)).toBeInTheDocument();
    expect(screen.queryByText("Average error (¢/kWh)")).not.toBeInTheDocument();
  });

  test("changes period and horizon, with errors converted to cents per kWh", async () => {
    renderReport({ data: exampleReliabilityReport() });
    const user = userEvent.setup();
    expect(screen.getByText("2.00")).toBeInTheDocument();
    expect(screen.getByText(/Preliminary evidence/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "7 days" }));
    expect(screen.getByRole("button", { name: "7 days" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /\+3 h/ }));
    expect(screen.queryByText("Average error (¢/kWh)")).not.toBeInTheDocument();
  });

  test("does not display mocked metrics when report request fails", () => {
    renderReport({ isError: true });
    expect(screen.getByText("Reliability data is unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Forecast evidence")).not.toBeInTheDocument();
  });

  test("renders the French empty state", () => {
    setLanguage("fr");
    renderReport({ data: emptyReliabilityReport() });
    expect(screen.getByRole("heading", { name: "Puis-je faire confiance aux prévisions ?" })).toBeInTheDocument();
    expect(screen.getByText(/Aucune prévision vérifiée/)).toBeInTheDocument();
  });
});

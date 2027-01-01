import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { setLanguage } from "../i18n/language";
import { TrendPanel } from "../components/market/MarketChart";

test("market chart reveals exact prices on click and keyboard selection", async () => {
  setLanguage("en");

  const user = userEvent.setup();
  const start = Date.parse("2026-12-31T12:00:00Z");

  const points = [
    {
      timestamp: new Date(start).toISOString(),
      priceCents: 1.234,
      kind: "actual",
    },
    {
      timestamp: new Date(start + 3600000).toISOString(),
      priceCents: 2.345,
      kind: "actual",
    },
  ];

  render(
    <TrendPanel
      title="Prices"
      points={points}
      start={start}
      end={start + 86400000}
      scale={[1, 3]}
    />
  );

  const first = screen.getByRole("button", { name: /1.234/ });
  const second = screen.getByRole("button", { name: /2.345/ });

  expect(second).toHaveAttribute("aria-pressed", "true");

  await user.click(first);

  expect(first).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("1.234")).toBeVisible();

  second.focus();
  await user.keyboard("{Enter}");

  expect(second).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("2.345")).toBeVisible();

  await user.click(
    screen.getByRole("button", { name: "Previous point" })
  );

  expect(first).toHaveAttribute("aria-pressed", "true");
});

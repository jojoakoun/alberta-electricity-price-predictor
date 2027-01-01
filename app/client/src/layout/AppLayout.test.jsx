import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { AppLayout } from "./AppLayout";
import { setLanguage } from "../i18n/language";

test("Now, Reliability and Learn are primary routes", async () => {
  setLanguage("en");
  localStorage.removeItem("wattwise-theme");

  const router = createMemoryRouter([{
    path: "/",
    element: <AppLayout />,
    children: [{
      index: true,
      element: <p>Now content</p>,
    }],
  }]);

  render(<RouterProvider router={router} />);

  const navigation = within(screen.getByRole("navigation"));

  expect(navigation.getAllByRole("link")).toHaveLength(3);
  expect(navigation.getByRole("link", { name: "Now" }))
    .toHaveAttribute("href", "/");
  expect(navigation.getByRole("link", { name: "Learn" }))
    .toHaveAttribute("href", "/learn");

  expect(navigation.getByRole("link", { name: "Reliability" }))
    .toHaveAttribute("href", "/reliability");

  expect(screen.getByRole("link", { name: "Technical report" }))
    .toHaveAttribute("href", "/reliability?view=technical");

  expect(screen.getByRole("link", { name: "Back to portfolio" }))
    .toHaveAttribute("href", "https://joelakoun.pages.dev/");

  const user = userEvent.setup();

  await user.click(screen.getByRole(
    "button", { name: "Switch to light mode" }
  ));

  expect(document.documentElement.dataset.theme).toBe("light");
  expect(localStorage.getItem("wattwise-theme")).toBe("light");

  await user.click(screen.getByRole(
    "button", { name: "Switch to dark mode" }
  ));

  expect(document.documentElement.dataset.theme).toBe("dark");
  localStorage.removeItem("wattwise-theme");
});

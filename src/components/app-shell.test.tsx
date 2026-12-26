import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "./app-shell";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("brand link", () => {
  // "/" shows sample data and is easily mistaken for the own account.
  it.each([
    ["account", "/account/home"],
    ["preview", "/"],
    ["auth", "/"],
  ] as const)("leads from the %s shell to %s", (mode, href) => {
    render(<AppShell mode={mode}>Inhalt</AppShell>);
    const links = screen.getAllByRole("link", { name: "LifeOS – Startseite" });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toHaveAttribute("href", href);
  });
});

it("never links from the account to the sample data", () => {
  render(<AppShell mode="account">Inhalt</AppShell>);
  for (const link of screen.getAllByRole("link"))
    expect(link).not.toHaveAttribute("href", "/");
});

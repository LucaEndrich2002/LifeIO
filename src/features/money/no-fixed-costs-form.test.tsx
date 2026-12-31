import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/no-fixed-costs-actions", () => ({ setNoFixedCosts: save }));
import { NoFixedCostsForm } from "./no-fixed-costs-form";

const form = (stated: boolean, first: string | null = null) => (
  <NoFixedCostsForm
    stated={stated}
    since="September 2026"
    first={first}
    href="/account/money/fixed?month=2026-12"
  />
);
const press = (name: string) =>
  act(async () => fireEvent.click(screen.getByRole("button", { name })));
const sent = () => (save.mock.lastCall![1] as FormData).get("stated");

describe("NoFixedCostsForm", () => {
  it("offers the statement while there is no entry", async () => {
    save.mockResolvedValue({ status: "success", message: "Gespeichert." });
    const { rerender } = render(form(false));
    expect(screen.getByText(/noch keine Fixkosten erfasst/)).toBeVisible();
    // Only the fixed-cost part is promised: income can still be missing.
    expect(
      screen.getByText(/Hast du ab September 2026 keine\?/),
    ).toHaveTextContent("es fehlen keine Angaben zu Fixkosten mehr");
    await press("Ich habe keine Fixkosten");
    expect(sent()).toBe("yes");
    // The page comes back with the statement; the answer stays readable.
    rerender(form(true));
    expect(
      screen.getByText(/dass du ab September 2026 keine Fixkosten hast/),
    ).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Gespeichert.");
    expect(
      screen.getByRole("button", { name: "Angabe zurücknehmen" }),
    ).toHaveFocus();
  });

  it("offers the months before a later first entry, and only those", async () => {
    save.mockResolvedValue({ status: "success", message: "Gespeichert." });
    const { rerender } = render(form(false, "Dezember 2026"));
    expect(
      screen.getByText(/Dein erster Eintrag beginnt im Dezember 2026/),
    ).toHaveTextContent("davor ab September 2026 fehlen Angaben zu Fixkosten");
    expect(screen.queryByText(/noch keine Fixkosten erfasst/)).toBeNull();
    await press("Davor keine Fixkosten");
    expect(sent()).toBe("yes");
    rerender(form(true, "Dezember 2026"));
    expect(
      screen.getByText(
        /ab September 2026 bis zu deinem ersten Eintrag im Dezember 2026/,
      ),
    ).toBeVisible();
    expect(screen.getByText(/Spätere Monate ändern sich nicht/)).toBeVisible();
  });

  it("stays in place when the statement is taken back", async () => {
    save.mockResolvedValue({ status: "success", message: "Zurückgenommen." });
    const { rerender } = render(form(true));
    expect(
      screen.getByText(/fehlen wieder Angaben zu Fixkosten/),
    ).toBeVisible();
    await press("Angabe zurücknehmen");
    expect(sent()).toBe("no");
    rerender(form(false));
    expect(screen.getByRole("status")).toHaveTextContent("Zurückgenommen.");
    expect(
      screen.getByRole("button", { name: "Ich habe keine Fixkosten" }),
    ).toHaveFocus();
  });

  it("reports a failure without changing what it shows", async () => {
    save.mockResolvedValue({ status: "error", message: "Nicht gespeichert." });
    render(form(false));
    await press("Ich habe keine Fixkosten");
    expect(screen.getByRole("alert")).toHaveTextContent("Nicht gespeichert.");
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ich habe keine Fixkosten" }),
    ).toBeEnabled();
  });
});

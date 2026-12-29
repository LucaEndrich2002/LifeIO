import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/onboarding-actions", () => ({ saveOnboarding: save }));
import { OnboardingForm, type InitialOnboardingForm } from "./onboarding-form";

const initial: InitialOnboardingForm = {
  revision: 1,
  month: "2026-12",
  decision: "saved",
  name: "",
  amount: null,
  expenses: [
    { name: "Miete", amount_minor: 90000 },
    { name: "Strom", amount_minor: 6000 },
    { name: "Netz", amount_minor: 4000 },
  ],
  tasks: [
    { title: "Umzug", priority: "normal", due_on: "" },
    { title: "Arzt", priority: "normal", due_on: "" },
  ],
  target: null,
  current: null,
  monthly: null,
};

// The answer names a row by its position at the time it was sent.
describe("OnboardingForm after removing a row", () => {
  it.each([
    [
      "expenses",
      "items.1.name",
      "Bezeichnung 2",
      "Fixkosten 2 entfernen",
      "Netz",
    ],
    ["tasks", "items.0.title", "Titel 1", "Aufgabe 1 entfernen", "Arzt"],
  ] as const)(
    "does not blame the next row (%s)",
    async (step, path, label, remove, next) => {
      save.mockResolvedValue({
        status: "error",
        message: "Bitte prüfe die markierten Angaben.",
        errors: { [path]: "Bitte gib eine Bezeichnung ein." },
      });
      render(<OnboardingForm step={step} initial={initial} />);
      await act(async () =>
        fireEvent.click(
          screen.getByRole("button", { name: "Speichern und weiter" }),
        ),
      );
      expect(screen.getByLabelText(label)).toBeInvalid();
      fireEvent.click(screen.getByRole("button", { name: remove }));
      expect(screen.getByLabelText(label)).toHaveValue(next);
      expect(screen.getByLabelText(label)).toBeValid();
    },
  );

  it("keeps the message at the wrong row when an earlier one goes", async () => {
    save.mockResolvedValue({
      status: "error",
      errors: { "items.1.name": "Bitte gib eine Bezeichnung ein." },
    });
    render(<OnboardingForm step="expenses" initial={initial} />);
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Speichern und weiter" }),
      ),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Fixkosten 1 entfernen" }),
    );
    expect(screen.getByLabelText("Bezeichnung 1")).toHaveValue("Strom");
    expect(screen.getByLabelText("Bezeichnung 1")).toBeInvalid();
    expect(screen.getByLabelText("Bezeichnung 2")).toBeValid();
  });
});

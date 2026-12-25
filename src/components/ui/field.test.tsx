import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConfirmCheckbox, Field, Input } from "./field";

describe("Field", () => {
  it("wires label, help and error ids", () => {
    render(
      <Field id="amount" label="Betrag (€)" help="Positiv" error="Ungültig">
        {(c) => <Input {...c} name="amount" />}
      </Field>,
    );
    const input = screen.getByLabelText("Betrag (€)");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toBe(
      "amount-help amount-error",
    );
    expect(screen.getByText("Ungültig")).toHaveAttribute("id", "amount-error");
  });

  it("omits error id and element without error", () => {
    render(
      <Field id="n" label="Name">
        {(c) => <Input {...c} />}
      </Field>,
    );
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Name")).not.toHaveAttribute(
      "aria-describedby",
    );
    expect(document.getElementById("n-error")).toBeNull();
  });

  it("supports a shared help id and extra describedBy", () => {
    render(
      <Field id="a" label="A" help="Hilfe" helpId="money-help" describedBy="x">
        {(c) => <Input {...c} />}
      </Field>,
    );
    expect(screen.getByLabelText("A").getAttribute("aria-describedby")).toBe(
      "money-help x",
    );
    expect(screen.getByText("Hilfe")).toHaveAttribute("id", "money-help");
  });
});

describe("Input", () => {
  it("nennt und prüft das Format in Browsern ohne Monatswähler", () => {
    render(<Input aria-label="Monat" type="month" />);
    const input = screen.getByLabelText("Monat");
    expect(input).toHaveAttribute("placeholder", "JJJJ-MM");
    const pattern = new RegExp(`^(?:${input.getAttribute("pattern")})$`, "v");
    for (const value of ["2000-01", "2026-12", "2100-12"])
      expect(value).toMatch(pattern);
    for (const value of ["12.2026", "2026-13", "2026-1", "1999-12", "2101-01"])
      expect(value).not.toMatch(pattern);
  });
  it("lässt andere Felder ohne Monatsformat", () => {
    render(<Input aria-label="Name" />);
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("pattern");
    expect(screen.getByLabelText("Name")).not.toHaveAttribute("placeholder");
  });
  it("keeps readOnly inputs read-only", () => {
    render(<Input aria-label="Budgetmonat" readOnly defaultValue="2026-09" />);
    expect(screen.getByLabelText("Budgetmonat")).toHaveAttribute("readonly");
  });
});

describe("ConfirmCheckbox", () => {
  it("names the confirm checkbox by its text", () => {
    render(
      <ConfirmCheckbox name="confirmed" value="yes">
        Diesen Eintrag endgültig löschen
      </ConfirmCheckbox>,
    );
    expect(
      screen.getByRole("checkbox", {
        name: "Diesen Eintrag endgültig löschen",
      }),
    ).toBeInTheDocument();
  });

  it("forwards type for radio choice cards", () => {
    render(
      <ConfirmCheckbox type="radio" name="c" value="a">
        Option A
      </ConfirmCheckbox>,
    );
    expect(screen.getByRole("radio", { name: "Option A" })).toBeInTheDocument();
  });
});

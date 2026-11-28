import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

describe("AuthForm", () => {
  it("asks for the password together with the code when confirming an address", () => {
    render(
      <AuthForm
        mode="confirm"
        action={vi.fn()}
        submitLabel="E-Mail bestätigen"
      />,
    );
    expect(screen.getByLabelText("E-Mail-Adresse")).toBeRequired();
    expect(screen.getByLabelText("Bestätigungscode")).toBeRequired();
    const password = screen.getByLabelText("Passwort");
    expect(password).toBeRequired();
    expect(password).toHaveAttribute("autocomplete", "current-password");
    expect(password).toHaveAccessibleDescription(
      "Das Passwort, das du bei der Registrierung gewählt hast.",
    );
  });
});

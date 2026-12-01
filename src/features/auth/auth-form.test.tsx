import { fireEvent, render, screen } from "@testing-library/react";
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
      "Das Passwort aus deiner Registrierung. Damit meldest du dich künftig an.",
    );
  });

  it("asks for a new password together with the recovery code", () => {
    render(
      <AuthForm
        mode="recovery"
        action={vi.fn()}
        submitLabel="Passwort speichern"
      />,
    );
    expect(screen.getByLabelText("E-Mail-Adresse")).toBeRequired();
    expect(screen.getByLabelText("Bestätigungscode")).toBeRequired();
    const password = screen.getByLabelText("Neues Passwort");
    expect(password).toBeRequired();
    expect(password).toHaveAttribute("autocomplete", "new-password");
    expect(password).toHaveAttribute("minlength", "12");
    expect(password).toHaveAccessibleDescription(
      "12 bis 128 Zeichen. Ein Passwortmanager hilft dir dabei.",
    );
  });

  it("asks for the current password when the session needs it", () => {
    render(
      <AuthForm
        mode="password"
        requireCurrentPassword
        action={vi.fn()}
        submitLabel="Passwort speichern"
      />,
    );
    const current = screen.getByLabelText("Aktuelles Passwort");
    expect(current).toBeRequired();
    expect(current).toHaveAttribute("type", "password");
    expect(current).toHaveAttribute("autocomplete", "current-password");
    expect(current).not.toHaveAttribute("minlength");
    expect(current).not.toHaveAccessibleDescription();
    const password = screen.getByLabelText("Neues Passwort");
    expect(password).toHaveAttribute("autocomplete", "new-password");
    expect(password).toHaveAttribute("minlength", "12");
    expect(
      current.compareDocumentPosition(password) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("omits the current password right after an e-mail code", () => {
    render(
      <AuthForm
        mode="password"
        action={vi.fn()}
        submitLabel="Passwort speichern"
      />,
    );
    expect(screen.queryByLabelText("Aktuelles Passwort")).toBeNull();
    expect(screen.getByLabelText("Neues Passwort")).toBeRequired();
  });

  it("asks for the current password once the server requires it", async () => {
    const action = vi.fn().mockResolvedValue({
      status: "error",
      message: "Bitte gib zur Sicherheit dein aktuelles Passwort ein.",
      errors: { currentPassword: "Bitte gib dein aktuelles Passwort ein." },
    });
    render(
      <AuthForm
        mode="password"
        action={action}
        submitLabel="Passwort speichern"
      />,
    );
    const password = screen.getByLabelText("Neues Passwort");
    fireEvent.change(password, { target: { value: "a new long password" } });
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Bitte gib zur Sicherheit dein aktuelles Passwort ein.",
    );
    expect(
      screen.getByLabelText("Aktuelles Passwort"),
    ).toHaveAccessibleDescription(
      "Fehler: Bitte gib dein aktuelles Passwort ein.",
    );
    expect(password).toHaveValue("a new long password");
    expect((action.mock.calls[0]?.[1] as FormData).has("currentPassword")).toBe(
      false,
    );
  });
});

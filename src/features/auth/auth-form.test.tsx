import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";
import type { FormState } from "./form-state";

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
      "12 bis 72 Zeichen. Ein Passwortmanager hilft dir dabei.",
    );
  });

  it("sends incomplete input, so the error stays next to the field", async () => {
    // A browser bubble alone disappears, and the form then looks submitted.
    // jsdom only blocks missing values; account.spec.ts covers a short password.
    const action = vi.fn().mockResolvedValue({
      status: "error",
      message: "Bitte prüfe deine Eingaben.",
      errors: { password: "Verwende mindestens 12 Zeichen." },
    });
    render(
      <AuthForm mode="signup" action={action} submitLabel="Konto erstellen" />,
    );
    fireEvent.change(screen.getByLabelText("E-Mail-Adresse"), {
      target: { value: "person@example.test" },
    });
    const password = screen.getByLabelText("Passwort");
    fireEvent.click(screen.getByRole("button", { name: "Konto erstellen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Bitte prüfe deine Eingaben.",
    );
    expect(password).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(password).toHaveFocus());
    expect(password).toHaveAccessibleDescription(
      /Fehler: Verwende mindestens 12 Zeichen\./,
    );
    expect(screen.getByLabelText("E-Mail-Adresse")).toHaveValue(
      "person@example.test",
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

  it("keeps the current password once asked, also after other errors", async () => {
    const action = vi
      .fn()
      .mockResolvedValueOnce({
        status: "error",
        message: "Bitte gib zur Sicherheit dein aktuelles Passwort ein.",
        errors: { currentPassword: "Bitte gib dein aktuelles Passwort ein." },
      })
      .mockResolvedValue({
        status: "error",
        message: "Bitte prüfe deine Eingaben.",
        errors: { password: "Wähle ein anderes Passwort als dein aktuelles." },
      });
    render(
      <AuthForm
        mode="password"
        action={action}
        submitLabel="Passwort speichern"
      />,
    );
    fireEvent.change(screen.getByLabelText("Neues Passwort"), {
      target: { value: "a new long password" },
    });
    const submit = screen.getByRole("button", { name: "Passwort speichern" });
    fireEvent.click(submit);
    const current = await screen.findByLabelText("Aktuelles Passwort");
    fireEvent.change(current, { target: { value: "current password" } });
    fireEvent.click(submit);
    // The alert of the first answer is still there; wait for the new text.
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Bitte prüfe deine Eingaben.",
      ),
    );
    expect(screen.getByLabelText("Aktuelles Passwort")).toHaveValue(
      "current password",
    );
    // Clearing it to retype must not remove the field either.
    fireEvent.change(screen.getByLabelText("Aktuelles Passwort"), {
      target: { value: "" },
    });
    expect(screen.getByLabelText("Aktuelles Passwort")).toBeRequired();
    fireEvent.change(screen.getByLabelText("Aktuelles Passwort"), {
      target: { value: "current password" },
    });
    fireEvent.click(submit);
    await waitFor(() => expect(action).toHaveBeenCalledTimes(3));
    expect((action.mock.calls[2]?.[1] as FormData).get("currentPassword")).toBe(
      "current password",
    );
  });

  it("keeps the focus and announces a repeated error again", async () => {
    const answers: ((state: FormState) => void)[] = [];
    const action = vi.fn(
      () => new Promise<FormState>((resolve) => answers.push(resolve)),
    );
    render(<AuthForm mode="login" action={action} submitLabel="Anmelden" />);
    const submit = screen.getByRole("button", { name: "Anmelden" });
    for (const attempt of [1, 2]) {
      fireEvent.click(submit, { detail: 1 });
      await waitFor(() => expect(action).toHaveBeenCalledTimes(attempt));
      expect(submit).toHaveAttribute("aria-disabled", "true");
      expect(submit).toHaveFocus();
      // Only an alert that appears again is read out again. The old one keeps
      // its place, or a double click would hit a link below the button.
      const waiting = screen.queryByRole("alert");
      if (attempt === 2) expect(waiting).toHaveClass("invisible");
      fireEvent.click(submit, { detail: 1 });
      await act(async () =>
        answers.at(-1)!({ status: "error", message: "Falsches Passwort." }),
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Falsches Passwort.");
      expect(screen.getByRole("alert")).not.toHaveClass("invisible");
      expect(screen.getByRole("alert")).not.toBe(waiting);
      expect(action).toHaveBeenCalledTimes(attempt);
      expect(submit).toHaveFocus();
    }
  });

  it("leaves the focus in the field after Enter", async () => {
    const action = vi
      .fn()
      .mockResolvedValue({ status: "error", message: "Falsches Passwort." });
    render(<AuthForm mode="login" action={action} submitLabel="Anmelden" />);
    const password = screen.getByLabelText("Passwort");
    password.focus();
    // Browsers turn Enter into a click on the button, with `detail` 0.
    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(password).toHaveFocus();
  });
});

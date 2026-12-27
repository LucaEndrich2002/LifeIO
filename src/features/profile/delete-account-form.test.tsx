import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const remove = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth-actions", () => ({ deleteAccount: remove }));
import { DeleteAccountForm } from "./delete-account-form";

describe("DeleteAccountForm", () => {
  it("asks for the current password and explicit consent before deleting", async () => {
    remove.mockResolvedValue({
      status: "error",
      message: "Das Passwort stimmt nicht. Dein Konto wurde nicht gelöscht.",
      errors: { password: "Bitte gib dein aktuelles Passwort ein." },
    });
    render(<DeleteAccountForm />);
    const password = screen.getByLabelText("Aktuelles Passwort");
    expect(password).toHaveAttribute("type", "password");
    expect(password).toHaveAttribute("autocomplete", "current-password");
    const consent = screen.getByRole("checkbox", {
      name: /endgültig gelöscht/,
    });
    expect(consent).toBeRequired();
    expect(consent).not.toHaveAttribute("aria-invalid");
    expect(consent).not.toHaveAttribute("aria-describedby");
    fireEvent.change(password, { target: { value: "secret" } });
    fireEvent.click(consent);
    fireEvent.click(
      screen.getByRole("button", { name: "Konto endgültig löschen" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Dein Konto wurde nicht gelöscht.",
    );
    const sent = remove.mock.calls[0]?.[1] as FormData;
    expect(sent.get("password")).toBe("secret");
    expect(sent.get("confirm")).toBe("on");
    expect(password).toHaveAccessibleDescription(
      /Bitte gib dein aktuelles Passwort ein./,
    );
  });

  it("shows server consent errors at the checkbox and clears them after a corrected submission", async () => {
    const message = "Bitte bestätige, dass du dein Konto löschen willst.";
    remove
      .mockResolvedValueOnce({
        status: "error",
        message: "Bitte prüfe deine Eingaben.",
        errors: { confirm: message },
      })
      .mockResolvedValueOnce({
        status: "error",
        message: "Das Passwort stimmt nicht. Dein Konto wurde nicht gelöscht.",
        errors: { password: "Bitte gib dein aktuelles Passwort ein." },
      });
    render(<DeleteAccountForm />);
    const consent = screen.getByRole("checkbox", {
      name: /endgültig gelöscht/,
    });
    const password = screen.getByLabelText("Aktuelles Passwort");
    fireEvent.change(password, { target: { value: "current password" } });
    // Simulate a request that bypassed the browser's required-field check.
    fireEvent.submit(consent.closest("form")!);

    expect(await screen.findByText(message)).toBeVisible();
    expect(consent).toHaveAccessibleDescription(`Fehler: ${message}`);
    expect(consent).toHaveAttribute("aria-invalid", "true");
    expect(consent).not.toBeChecked();
    expect(consent).toBeRequired();
    const sent = remove.mock.calls[0]?.[1] as FormData;
    expect(sent.has("confirm")).toBe(false);

    fireEvent.change(password, { target: { value: "current password" } });
    fireEvent.click(consent);
    fireEvent.click(
      screen.getByRole("button", { name: "Konto endgültig löschen" }),
    );
    await waitFor(() => expect(consent).not.toHaveAttribute("aria-invalid"));
    expect(consent).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText(message)).not.toBeInTheDocument();
    expect(password).toHaveAccessibleDescription(
      /Bitte gib dein aktuelles Passwort ein./,
    );
    const corrected = remove.mock.calls[1]?.[1] as FormData;
    expect(corrected.get("confirm")).toBe("on");
  });

  it("keeps the focus and announces a repeated error again", async () => {
    const answers: ((state: object) => void)[] = [];
    remove.mockImplementation(
      () => new Promise((resolve) => answers.push(resolve)),
    );
    render(<DeleteAccountForm />);
    const button = screen.getByRole("button");
    for (const attempt of [1, 2]) {
      fireEvent.change(screen.getByLabelText("Aktuelles Passwort"), {
        target: { value: "secret" },
      });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(button, { detail: 1 });
      await waitFor(() => expect(remove).toHaveBeenCalledTimes(attempt));
      expect(button).toHaveAttribute("aria-disabled", "true");
      const waiting = screen.queryByRole("alert");
      if (attempt === 2) expect(waiting).toHaveClass("invisible");
      // A second click must not delete twice.
      fireEvent.click(button, { detail: 1 });
      await act(async () =>
        answers.at(-1)!({ status: "error", message: "Nicht gelöscht." }),
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Nicht gelöscht.");
      expect(screen.getByRole("alert")).not.toHaveClass("invisible");
      expect(screen.getByRole("alert")).not.toBe(waiting);
      expect(remove).toHaveBeenCalledTimes(attempt);
      expect(button).toHaveFocus();
    }
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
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
});

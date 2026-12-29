import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth-actions", () => ({
  changePassword: vi.fn(),
  confirmEmail: vi.fn(),
  requestRecovery: vi.fn(),
  resendConfirmation: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  verifyRecovery: vi.fn(),
}));
import { AuthScreen } from "./auth-screen";

describe("AuthScreen", () => {
  it("confirms a deleted account on the login page", () => {
    render(<AuthScreen mode="login" notice="account-deleted" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Dein Konto und alle deine Daten wurden gelöscht.",
    );
  });

  it("says that other devices are still signed in", () => {
    render(<AuthScreen mode="login" notice="devices-not-signed-out" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Andere Geräte wurden deshalb nicht abgemeldet. Melde dich an und versuche es im Profil erneut.",
    );
  });

  it("shows no notice otherwise", () => {
    render(<AuthScreen mode="login" />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("offers recovery on the password page", () => {
    render(<AuthScreen mode="password" />);
    expect(
      screen.getByRole("link", { name: "Passwort vergessen?" }),
    ).toHaveAttribute("href", "/auth/recover");
  });

  it("leads back to the profile from the password page, not to the login", () => {
    render(<AuthScreen mode="password" />);
    expect(
      screen.getByRole("link", { name: "Zurück zum Profil" }),
    ).toHaveAttribute("href", "/account");
    expect(screen.queryByRole("link", { name: "Zur Anmeldung" })).toBeNull();
  });

  it("says when a password after an e-mail code was not saved", () => {
    render(<AuthScreen mode="password" notice="password-not-set" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Dein Passwort wurde noch nicht gespeichert. Lege es hier fest.",
    );
  });

  it("says why an unsafe password after an e-mail code was not saved", () => {
    render(<AuthScreen mode="password" notice="password-unsafe" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Dein Passwort wurde noch nicht gespeichert, weil es zu unsicher ist",
    );
  });
});

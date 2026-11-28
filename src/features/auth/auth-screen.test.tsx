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

  it("shows no notice otherwise", () => {
    render(<AuthScreen mode="login" />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});

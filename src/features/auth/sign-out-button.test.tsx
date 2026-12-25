import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FormState } from "./form-state";

const actions = vi.hoisted(() => ({
  signOut: vi.fn(),
  signOutAllDevices: vi.fn(),
}));
vi.mock("@/server/auth-actions", () => actions);
import { SignOutButton } from "./sign-out-button";

const labels = () =>
  screen.getAllByRole("button").map((button) => button.textContent);

describe("SignOutButton", () => {
  it("offers only the local sign-out by default", () => {
    render(<SignOutButton />);
    expect(labels()).toEqual(["Abmelden"]);
  });

  it.each([
    {
      clicked: "Abmelden",
      called: actions.signOut,
      other: actions.signOutAllDevices,
      pending: ["Abmelden …", "Auf allen Geräten abmelden"],
    },
    {
      clicked: "Auf allen Geräten abmelden",
      called: actions.signOutAllDevices,
      other: actions.signOut,
      pending: ["Abmelden", "Abmelden …"],
    },
  ])(
    "„$clicked“ runs only its own action, blocks both buttons and shows its error",
    async ({ clicked, called, other, pending }) => {
      let finish!: (state: FormState) => void;
      called.mockReturnValue(
        new Promise<FormState>((resolve) => (finish = resolve)),
      );
      render(<SignOutButton allDevices />);
      fireEvent.click(screen.getByRole("button", { name: clicked }));
      await waitFor(() => expect(labels()).toEqual(pending));
      for (const button of screen.getAllByRole("button"))
        expect(button).toBeDisabled();
      finish({ status: "error", message: "Gerade nicht möglich." });
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Gerade nicht möglich.",
      );
      expect(labels()).toEqual(["Abmelden", "Auf allen Geräten abmelden"]);
      for (const button of screen.getAllByRole("button"))
        expect(button).toBeEnabled();
      expect(called).toHaveBeenCalledTimes(1);
      expect(other).not.toHaveBeenCalled();
    },
  );
});

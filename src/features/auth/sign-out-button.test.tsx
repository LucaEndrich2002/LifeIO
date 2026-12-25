import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FormState } from "./form-state";

const actions = vi.hoisted(() => ({
  signOut: vi.fn(),
  signOutAllDevices: vi.fn(),
}));
vi.mock("@/server/auth-actions", () => actions);
import { SignOutButton } from "./sign-out-button";

const labels = () =>
  screen.getAllByRole("button").map((button) => button.textContent);

beforeEach(() => vi.resetAllMocks());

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
      index: 0,
    },
    {
      clicked: "Auf allen Geräten abmelden",
      called: actions.signOutAllDevices,
      other: actions.signOut,
      pending: ["Abmelden", "Abmelden …"],
      index: 1,
    },
  ])(
    "„$clicked“ runs only its own action once, keeps the focus and shows its error",
    async ({ clicked, called, other, pending, index }) => {
      let finish!: (state: FormState) => void;
      called.mockReturnValue(
        new Promise<FormState>((resolve) => (finish = resolve)),
      );
      render(<SignOutButton allDevices />);
      const button = screen.getAllByRole("button")[index]!;
      expect(button).toHaveTextContent(clicked);
      fireEvent.click(button);
      await waitFor(() => expect(labels()).toEqual(pending));
      expect(button).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(button);
      finish({ status: "error", message: "Gerade nicht möglich." });
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Gerade nicht möglich.",
      );
      expect(labels()).toEqual(["Abmelden", "Auf allen Geräten abmelden"]);
      // Focus stays for the retry that the message asks for.
      expect(button).toHaveFocus();
      expect(button).toHaveAttribute("aria-disabled", "false");
      expect(called).toHaveBeenCalledTimes(1);
      expect(other).not.toHaveBeenCalled();
    },
  );

  it("shows each error at its own button", async () => {
    actions.signOutAllDevices.mockResolvedValue({
      status: "error",
      message: "Alle: nicht möglich.",
    });
    actions.signOut.mockResolvedValue({
      status: "error",
      message: "Hier: nicht möglich.",
    });
    render(<SignOutButton allDevices />);
    const [here, everywhere] = screen.getAllByRole("button");
    fireEvent.click(everywhere!);
    await screen.findByText("Alle: nicht möglich.");
    fireEvent.click(here!);
    expect(
      (await screen.findByText("Hier: nicht möglich.")).closest("form"),
    ).toContainElement(here!);
  });
});

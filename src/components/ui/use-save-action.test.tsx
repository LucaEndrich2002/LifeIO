import { act, fireEvent, render, screen } from "@testing-library/react";
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { Component, useEffect, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { FormState } from "@/features/auth/form-state";
import { FormAlert } from "./form-alert";
import { useSaveAction } from "./use-save-action";

const save =
  vi.fn<(previous: FormState, form: FormData) => Promise<FormState>>();
const changed = vi.fn<(state: FormState) => void>();
const caught = vi.fn<(error: unknown) => void>();

// Stands for the boundary of Next.js that carries out a redirect.
class Boundary extends Component<{ children: ReactNode }, { left: boolean }> {
  state = { left: false };
  static getDerivedStateFromError = () => ({ left: true });
  componentDidCatch = caught;
  render() {
    return this.state.left ? <p>Weitergeleitet</p> : this.props.children;
  }
}
function Example() {
  const [state, action, pending] = useSaveAction(save);
  useEffect(() => {
    changed(state);
  }, [state]);
  return (
    <form action={action}>
      <button disabled={pending}>Speichern</button>
      <FormAlert message={state.message} />
    </form>
  );
}
const submit = () =>
  act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Speichern" })),
  );

describe("useSaveAction", () => {
  it("passes the redirect after a save on unchanged", async () => {
    // React also logs what a boundary caught.
    vi.spyOn(console, "error").mockImplementation(() => {});
    // The way Next.js rejects the action promise of a save that redirects.
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;push;/account/money?month=2026-12;307;",
    });
    save.mockRejectedValue(redirect);
    render(
      <Boundary>
        <Example />
      </Boundary>,
    );
    await submit();
    expect(screen.getByText("Weitergeleitet")).toBeVisible();
    expect(caught).toHaveBeenCalledOnce();
    expect(caught.mock.lastCall?.[0]).toBe(redirect);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("asks for a reload when the deployment no longer knows the action", async () => {
    save.mockRejectedValue(
      new UnrecognizedActionError('Server Action "a" was not found.'),
    );
    render(<Example />);
    await submit();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "LifeOS wurde inzwischen aktualisiert. Bitte lade die Seite neu und trage deine Angaben erneut ein.",
    );
    expect(screen.getByRole("button", { name: "Speichern" })).toBeEnabled();
  });

  it("reports every save without an answer as a new error", async () => {
    save.mockRejectedValue(
      new Error("An unexpected response was received from the server."),
    );
    render(<Example />);
    await submit();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Das Speichern wurde nicht bestätigt, vielleicht wegen deiner Internetverbindung. Ob gespeichert wurde, ist nicht sicher. Deine Eingaben bleiben erhalten. Bitte versuche es erneut.",
    );
    await submit();
    // Effects that depend on the state run again only for another object.
    const [idle, first, second, ...more] = changed.mock.calls.map(
      ([state]) => state,
    );
    expect(idle).toEqual({ status: "idle" });
    expect(first).toMatchObject({ status: "error" });
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(more).toEqual([]);
  });
});

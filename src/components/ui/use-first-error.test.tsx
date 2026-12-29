import { act, fireEvent, render, screen } from "@testing-library/react";
import { useActionState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FormState } from "@/features/auth/form-state";
import { FormAlert } from "./form-alert";
import { useFirstError } from "./use-first-error";

const save = vi.fn<() => Promise<FormState>>();
function Example() {
  const [state, action, pending] = useActionState(save, {
    status: "idle",
  } as FormState);
  return (
    <main tabIndex={-1}>
      <form ref={useFirstError(state)} action={action}>
        <fieldset disabled={pending}>
          <input aria-label="Name" aria-invalid={Boolean(state.errors?.name)} />
          <button type="button">Zeile hinzufügen</button>
          <button>Speichern</button>
        </fieldset>
        <FormAlert message={state.message} />
      </form>
      <button>Anderswo</button>
    </main>
  );
}
const button = (name = "Speichern") => screen.getByRole("button", { name });
/** Browsers drop the focus of a disabled button; jsdom has to be told. */
function drop() {
  button("Anderswo").focus();
  button("Anderswo").blur();
}
async function submit(meanwhile = drop) {
  let answer!: (state: FormState) => void;
  save.mockImplementation(() => new Promise((resolve) => (answer = resolve)));
  button().focus();
  await act(async () => fireEvent.click(button()));
  meanwhile();
  return (state: FormState) => act(async () => answer(state));
}
const failed: FormState = { status: "error", message: "Bitte erneut." };

describe("a form after a failed save", () => {
  beforeEach(() => {
    render(<Example />);
  });

  it("leaves the focus alone before the first save", () => {
    expect(document.body).toHaveFocus();
  });

  it("returns the focus to the button when no field is wrong", async () => {
    await (
      await submit()
    )(failed);
    expect(button()).toHaveFocus();
  });

  // Safari focuses the nearest focusable parent of a clicked button instead.
  it("returns the focus from the surrounding page", async () => {
    await (
      await submit(() => screen.getByRole("main").focus())
    )(failed);
    expect(button()).toHaveFocus();
  });

  it("prefers the wrong field", async () => {
    await (
      await submit()
    )({ ...failed, errors: { name: "Fehlt." } });
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("does not take the focus from another place", async () => {
    await (
      await submit(() => button("Anderswo").focus())
    )(failed);
    expect(button("Anderswo")).toHaveFocus();
  });

  // A screen reader only reads a change out, and the text is the same.
  it("inserts a repeated message anew", async () => {
    await (
      await submit()
    )(failed);
    const first = screen.getByRole("alert");
    const answer = await submit();
    expect(screen.getByText("Bitte erneut.").parentElement).toHaveClass(
      "invisible",
    );
    await answer(failed);
    expect(screen.getByRole("alert")).not.toHaveClass("invisible");
    expect(screen.getByRole("alert")).not.toBe(first);
  });
});

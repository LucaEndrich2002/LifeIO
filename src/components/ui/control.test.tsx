import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { Checkbox, Input, Select, Textarea } from "./field";

function Form() {
  const [values, setValues] = useState({
    email: "",
    note: "",
    kind: "a",
    password: "",
  });
  const [confirmed, setConfirmed] = useState(false);
  const [choice, setChoice] = useState("second");
  const set =
    (name: keyof typeof values) =>
    ({ target: { value } }: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [name]: value }));
  return (
    <form>
      <Input aria-label="E-Mail" value={values.email} onChange={set("email")} />
      <Textarea aria-label="Notiz" value={values.note} onChange={set("note")} />
      <Select aria-label="Art" value={values.kind} onChange={set("kind")}>
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>
      <Checkbox
        aria-label="Bestätigt"
        checked={confirmed}
        onChange={(event) => setConfirmed(event.target.checked)}
      />
      {["first", "second"].map((value) => (
        <Checkbox
          key={value}
          type="radio"
          name="choice"
          aria-label={value}
          checked={choice === value}
          onChange={() => setChoice(value)}
        />
      ))}
      <Input
        aria-label="Passwort"
        value={values.password}
        onChange={set("password")}
      />
      <output>{JSON.stringify({ ...values, confirmed, choice })}</output>
    </form>
  );
}

describe("Eingaben vor der Hydration", () => {
  let root: Root | undefined;
  const container = document.createElement("div");
  afterEach(async () => {
    await act(async () => root?.unmount());
    container.remove();
  });
  async function open(early: () => void) {
    container.innerHTML = renderToString(<Form />);
    document.body.append(container);
    early();
    await act(async () => {
      root = hydrateRoot(container, <Form />);
    });
  }
  const state = () => JSON.parse(screen.getByRole("status").textContent!);

  it("bleiben in jedem Feld erhalten, wenn danach weitergetippt wird", async () => {
    await open(() => {
      screen.getByLabelText<HTMLInputElement>("E-Mail").value =
        "a@example.test";
      screen.getByLabelText<HTMLTextAreaElement>("Notiz").value = "Text";
      screen.getByLabelText<HTMLSelectElement>("Art").value = "b";
      screen.getByLabelText<HTMLInputElement>("Bestätigt").checked = true;
      screen.getByLabelText<HTMLInputElement>("first").checked = true;
    });
    fireEvent.change(screen.getByLabelText("Passwort"), {
      target: { value: "secret" },
    });
    expect(screen.getByLabelText("E-Mail")).toHaveValue("a@example.test");
    expect(screen.getByLabelText("Notiz")).toHaveValue("Text");
    expect(screen.getByLabelText("Art")).toHaveValue("b");
    expect(screen.getByLabelText("Bestätigt")).toBeChecked();
    expect(screen.getByLabelText("first")).toBeChecked();
    expect(state()).toEqual({
      email: "a@example.test",
      note: "Text",
      kind: "b",
      password: "secret",
      confirmed: true,
      choice: "first",
    });
  });

  it("ändern nichts, wenn niemand etwas eingegeben hat", async () => {
    await open(() => {});
    expect(state()).toEqual({
      email: "",
      note: "",
      kind: "a",
      password: "",
      confirmed: false,
      choice: "second",
    });
  });
});

describe("Eingaben nach dem Absenden", () => {
  it("bleiben stehen, wenn React das Formular zurücksetzt", () => {
    // React resets a form after every action, also after a failed one.
    render(<Form />);
    fireEvent.change(screen.getByLabelText("E-Mail"), {
      target: { value: "a@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Notiz"), {
      target: { value: "Text" },
    });
    fireEvent.change(screen.getByLabelText("Art"), { target: { value: "b" } });
    fireEvent.click(screen.getByLabelText("Bestätigt"));
    fireEvent.click(screen.getByLabelText("first"));
    screen.getByLabelText<HTMLInputElement>("E-Mail").form!.reset();
    expect(screen.getByLabelText("E-Mail")).toHaveValue("a@example.test");
    expect(screen.getByLabelText("Notiz")).toHaveValue("Text");
    expect(screen.getByLabelText("Art")).toHaveValue("b");
    expect(screen.getByLabelText("Bestätigt")).toBeChecked();
    expect(screen.getByLabelText("first")).toBeChecked();
    expect(screen.getByLabelText("second")).not.toBeChecked();
  });
});

// CSS counts every dropdown and checkbox as read-only.
it("greys out locked text fields only, not dropdowns", () => {
  render(
    <>
      <Input aria-label="Text" />
      <Select aria-label="Auswahl" />
    </>,
  );
  expect(screen.getByLabelText("Text")).toHaveClass("read-only:bg-muted");
  expect(screen.getByLabelText("Auswahl")).not.toHaveClass(
    "read-only:bg-muted",
  );
});

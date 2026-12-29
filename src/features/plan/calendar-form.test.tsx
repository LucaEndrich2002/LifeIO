import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/server/calendar-actions", () => ({ saveCalendarEvent: save }));
import { repeatedTimeMessage } from "@/domain/calendar";
import { CalendarForm, type CalendarInitial } from "./calendar-form";

const initial: CalendarInitial = {
  id: "00000000-0000-4000-8000-000000000001",
  revision: 0,
  operation: "create",
  view: "day",
  day: "2026-12-27",
  page: 0,
  title: "",
  time_zone: "Europe/Berlin",
  start_local: "2026-12-27T19:00",
  end_local: "2026-12-27T20:00",
  start_occurrence: "auto",
  end_occurrence: "auto",
};
const submit = async () => {
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Termin speichern" })),
  );
};

describe("CalendarForm", () => {
  const show = (operation: CalendarInitial["operation"]) =>
    render(
      <CalendarForm
        initial={{ ...initial, operation }}
        timeZones={["UTC", "America/New_York", "Europe/Berlin"]}
      />,
    );
  beforeEach(() => {
    save.mockReset();
  });

  it("shows the first wrong field after every failed save", async () => {
    show("create");
    // On a small phone the title is off screen while the button is visible.
    const shown = vi.spyOn(Element.prototype, "scrollIntoView");
    save.mockImplementation(async () => ({
      status: "error",
      message: "Bitte prüfe die Angaben. Es wurde nichts gespeichert.",
      errors: { title: "Bitte gib einen Titel ein.", end_local: "Zu früh." },
    }));
    const title = screen.getByLabelText("Titel des Termins");
    for (const attempt of [1, 2]) {
      await submit();
      expect(title).toHaveFocus();
      expect(shown).toHaveBeenCalledTimes(attempt);
      expect(shown.mock.contexts.at(-1)).toBe(title);
      title.blur();
    }
  });

  it("does not offer to leave a form that only has a wrong field", async () => {
    show("update");
    save.mockResolvedValue({
      status: "error",
      message: "Bitte prüfe die Angaben. Es wurde nichts gespeichert.",
      errors: { title: "Bitte gib einen Titel ein." },
    });
    await submit();
    expect(screen.getByRole("alert")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toBeNull();
  });

  // Nothing is saved yet, and leaving the form would drop the input.
  it("offers no saved state for a new event", async () => {
    show("create");
    save.mockResolvedValue({ status: "error", message: "Nicht möglich." });
    await submit();
    expect(screen.getByRole("alert")).toHaveTextContent("Nicht möglich.");
    expect(
      screen.queryByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toBeNull();
  });

  it("offers the saved state after a conflict and keeps the chosen zone", async () => {
    show("update");
    const zone = screen.getByLabelText("Zeitzone des Termins");
    fireEvent.change(zone, { target: { value: "America/New_York" } });
    save.mockResolvedValue({
      status: "error",
      message: "Dieser Termin wurde inzwischen geändert.",
    });
    await submit();
    expect(
      screen.getByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toBeVisible();
    expect(zone).toHaveValue("America/New_York");
    await submit();
    expect((save.mock.calls[1]?.[1] as FormData).get("time_zone")).toBe(
      "America/New_York",
    );
  });

  it("asks which of two equal clock times is meant only when there are two", async () => {
    show("create");
    const choice = "Beginn: bei doppelter Uhrzeit";
    expect(screen.queryByLabelText(choice)).toBeNull();
    save.mockResolvedValueOnce({
      status: "error",
      message: "Bitte prüfe die Angaben.",
      errors: { start_local: repeatedTimeMessage },
    });
    await submit();
    expect(screen.queryByLabelText("Ende: bei doppelter Uhrzeit")).toBeNull();
    fireEvent.change(screen.getByLabelText(choice), {
      target: { value: "later" },
    });
    save.mockResolvedValueOnce({ status: "idle" });
    await submit();
    const sent = save.mock.lastCall![1] as FormData;
    expect(sent.get("start_occurrence")).toBe("later");
    expect(sent.get("end_occurrence")).toBe("auto");
    expect(screen.getByLabelText(choice)).toHaveValue("later");
  });

  it("keeps the open question while it is being answered", () => {
    render(
      <CalendarForm
        initial={{
          ...initial,
          operation: "update",
          start_local: "2026-10-25T02:30",
          start_occurrence: "later",
        }}
        timeZones={["UTC", "Europe/Berlin"]}
      />,
    );
    const choice = screen.getByLabelText("Beginn: bei doppelter Uhrzeit");
    fireEvent.change(choice, { target: { value: "auto" } });
    expect(choice).toBeInTheDocument();
  });

  it.each([
    ["Beginn", "2026-11-10T10:00"],
    ["Zeitzone des Termins", "UTC"],
  ])("drops the answer when %s changes", async (label, value) => {
    render(
      <CalendarForm
        initial={{
          ...initial,
          operation: "update",
          start_local: "2026-10-25T02:30",
          start_occurrence: "later",
        }}
        timeZones={["UTC", "Europe/Berlin"]}
      />,
    );
    const choice = "Beginn: bei doppelter Uhrzeit";
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
    expect(screen.queryByLabelText(choice)).toBeNull();
    // The server asks again, also a second time for a later change.
    const repeated = {
      status: "error",
      message: "Bitte prüfe die Angaben.",
      errors: { start_local: repeatedTimeMessage },
    };
    for (const next of ["2026-10-25T02:10", "2026-10-25T02:20"]) {
      save.mockResolvedValueOnce({ ...repeated });
      await submit();
      const sent = save.mock.lastCall![1] as FormData;
      expect(sent.get("start_occurrence")).toBe("auto");
      expect(screen.getByLabelText(choice)).toHaveValue("auto");
      fireEvent.change(screen.getByLabelText("Beginn"), {
        target: { value: next },
      });
      expect(screen.queryByLabelText(choice)).toBeNull();
      expect(screen.queryByText(repeatedTimeMessage)).toBeNull();
    }
  });
});

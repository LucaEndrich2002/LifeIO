// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Real Supabase clients on purpose, as in identity.test.ts: they return a
// broken connection as an error and do not throw it.
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) =>
      value ? jar.set(name, value) : jar.delete(name),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("@/lib/env/public", () => ({
  getSupabasePublicEnv: () => ({
    url: "http://127.0.0.1:54321",
    publishableKey: "test",
  }),
}));
import type { FormState } from "@/features/auth/form-state";
import { saveCalendarEvent } from "./calendar-actions";
import { saveGoal } from "./goal-actions";
import { saveGoalBudgetLink } from "./goal-budget-link-actions";
import { saveGoalPlanLink } from "./goal-plan-link-actions";
import { saveMilestone } from "./milestone-actions";
import { setNoFixedCosts } from "./no-fixed-costs-actions";
import { saveTransaction } from "./money-actions";
import {
  changeNotificationRead,
  checkNotifications,
} from "./notification-actions";
import { saveOnboarding } from "./onboarding-actions";
import { savePersonalGoal } from "./personal-goal-actions";
import { savePlan } from "./plan-actions";
import { saveProfile } from "./profile-actions";
import { saveTask } from "./task-actions";
import { saveWeeklyReview } from "./weekly-review-actions";

const id = "11111111-1111-4111-8111-111111111111";
const idle: FormState = { status: "idle" };
const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const created = { id, revision: "0", operation: "create" };

const typed: [string, () => Promise<FormState>][] = [
  [
    "task",
    () =>
      saveTask(
        idle,
        form({
          ...created,
          title: "Arzt",
          priority: "normal",
          due_on: "",
          day: "2026-12-29",
        }),
      ),
  ],
  [
    "income",
    () =>
      saveTransaction(
        "income",
        idle,
        form({
          ...created,
          return_month: "2026-12",
          name: "Gehalt",
          amount: "100",
          month: "2026-12",
        }),
      ),
  ],
  [
    "budget",
    () =>
      savePlan(
        "budget",
        idle,
        form({
          ...created,
          new_id: id,
          return_month: "2026-12",
          name: "Alltag",
          amount: "100",
          month: "2026-12",
        }),
      ),
  ],
  [
    "savings goal",
    () =>
      saveGoal(
        idle,
        form({
          ...created,
          entry_id: id,
          name: "Rad",
          target: "100",
          opening: "0",
          monthly: "10",
          month: "2026-12",
          deadline: "",
        }),
      ),
  ],
  [
    "personal goal",
    () =>
      savePersonalGoal(
        idle,
        form({ ...created, name: "Laufen", deadline: "" }),
      ),
  ],
  [
    "milestone",
    () =>
      saveMilestone(idle, form({ ...created, goal_id: id, title: "Start" })),
  ],
  [
    "event",
    () =>
      saveCalendarEvent(
        idle,
        form({
          ...created,
          operation: "update",
          day: "2026-12-29",
          title: "Arzt",
          time_zone: "Europe/Berlin",
          start_local: "2026-12-30T10:00",
          end_local: "2026-12-30T11:00",
          start_occurrence: "auto",
          end_occurrence: "auto",
        }),
      ),
  ],
  [
    "goal and budget",
    () =>
      saveGoalBudgetLink(
        idle,
        form({ id, goal_id: id, budget_id: id, operation: "create" }),
      ),
  ],
  [
    "goal and task",
    () =>
      saveGoalPlanLink(
        idle,
        form({
          id,
          goal_id: id,
          target_id: id,
          kind: "task",
          operation: "create",
        }),
      ),
  ],
  [
    "setup",
    () =>
      saveOnboarding(
        "goal",
        idle,
        form({ decision: "skipped", revision: "0" }),
      ),
  ],
  [
    "profile",
    () =>
      saveProfile(
        idle,
        form({
          display_name: "Mia",
          time_zone: "Europe/Berlin",
          currency: "EUR",
        }),
      ),
  ],
];
const untyped: typeof typed = [
  [
    "review",
    () => saveWeeklyReview(idle, form({ week: "2026-12-21", revision: "0" })),
  ],
  [
    "notification",
    () =>
      changeNotificationRead(idle, form({ id, revision: "0", read: "yes" })),
  ],
  ["no fixed costs", () => setNoFixedCosts(idle, form({ stated: "yes" }))],
];

const user = vi.fn<() => Response>();
const database = vi.fn<(path: string) => Response>();
beforeEach(() => {
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  jar.clear();
  jar.set(
    "sb-127-auth-token",
    "base64-" +
      encode({
        access_token: `${encode({ alg: "HS256" })}.${encode({ sub: "test-user", exp: expires_at })}.c2ln`,
        refresh_token: "test-refresh",
        token_type: "bearer",
        expires_in: 3600,
        expires_at,
        user: { id: "test-user" },
      }),
  );
  user.mockImplementation(() => Response.json({ id: "test-user" }));
  vi.stubGlobal("fetch", async (url: string) => {
    const path = new URL(url).pathname;
    return path === "/auth/v1/user" ? user() : database(path);
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe("a save while Auth is disturbed", () => {
  // Thrown, it would replace the form with the error page and lose the input.
  it.each(typed)("keeps the form (%s)", async (_name, save) => {
    user.mockImplementation(() => new Response("{}", { status: 503 }));
    expect(await save()).toEqual({
      status: "error",
      message: expect.stringContaining("Deine Eingaben bleiben erhalten."),
    });
    expect(database).not.toHaveBeenCalled();
  });

  // Thrown, the save hook would report a lost answer and doubt the save.
  it.each(untyped.filter(([name]) => name !== "notification"))(
    "says that nothing can be saved right now (%s)",
    async (_name, save) => {
      user.mockImplementation(() => new Response("{}", { status: 503 }));
      expect(await save()).toEqual({
        status: "error",
        message: expect.stringContaining("Speichern ist gerade nicht möglich."),
      });
      expect(database).not.toHaveBeenCalled();
    },
  );

  it("still asks for a sign-in when the session has ended", async () => {
    user.mockImplementation(() =>
      Response.json({ error_code: "session_not_found" }, { status: 403 }),
    );
    await expect(typed[0]![1]()).rejects.toThrow("redirect:/auth/login");
  });
});

const refuse = (code: string) =>
  database.mockImplementation((path) =>
    path.includes("/rpc/")
      ? Response.json({ code, message: "" }, { status: 400 })
      : Response.json({ time_zone: "Europe/Berlin" }),
  );

// These forms offer no link to a saved state, so the text must not ask for it.
describe("a new entry that the database refuses", () => {
  const month = "2026-12";
  const fixed = () =>
    savePlan(
      "fixed",
      idle,
      form({
        ...created,
        new_id: id,
        return_month: month,
        name: "Miete",
        amount: "100",
        month,
        end_month: "",
      }),
    );
  const event = () =>
    saveCalendarEvent(
      idle,
      form({
        ...created,
        day: "2026-12-29",
        title: "Arzt",
        time_zone: "Europe/Berlin",
        start_local: "2026-12-30T10:00",
        end_local: "2026-12-30T11:00",
        start_occurrence: "auto",
        end_occurrence: "auto",
      }),
    );
  const names = [
    "task",
    "income",
    "savings goal",
    "personal goal",
    "milestone",
  ];
  const entries: typeof typed = [
    ...typed.filter(([name]) => names.includes(name)),
    ["fixed cost", fixed],
    ["event", event],
  ];

  it("covers every form", () => expect(entries).toHaveLength(7));

  it.each(entries)("explains it without a dead end (%s)", async (_, save) => {
    // The first answer got lost, and the input was changed before the retry.
    refuse("40001");
    const saved = (await save()).message;
    expect(saved).toContain("wurde bereits gespeichert");
    expect(saved).toContain("Deine Eingaben bleiben");
    refuse("22023");
    const wrong = (await save()).message;
    for (const text of [saved, wrong])
      expect(text).not.toMatch(/aktuellen Stand|nicht mehr verfügbar/);
  });
});

describe("a savings goal change that the database refuses", () => {
  const change = (operation: string, values: Record<string, string>) =>
    saveGoal(
      idle,
      form({ id, entry_id: id, revision: "0", operation, ...values }),
    );

  it("marks the month when a changed savings rate begins too early", async () => {
    refuse("22023");
    const state = await change("update", {
      name: "Rad",
      target: "100",
      opening: "0",
      monthly: "10",
      month: "2026-09",
      deadline: "",
    });
    // True for every refused month; the field says what to do.
    expect(state.message).toBe("Bitte prüfe den Monat der Sparrate.");
    expect(state.errors?.month).toContain(
      "lässt sich die Rate nicht mehr ändern",
    );
  });

  // Only an update carries a savings rate.
  it("does not blame the savings rate for a refused deposit", async () => {
    refuse("22023");
    const state = await change("contribute", {
      amount: "10",
      date: "2026-01-15",
      note: "",
    });
    expect(state.message).toContain("konnte nicht gespeichert werden");
    expect(state.message).not.toContain("Sparrate");
    expect(state.errors).toBeUndefined();
  });
});

describe("a save while the database is disturbed", () => {
  const disturbed: [string, () => Response][] = [
    [
      "no connection",
      () => {
        throw new TypeError("fetch failed");
      },
    ],
    [
      "timeout",
      () => Response.json({ code: "57014", message: "" }, { status: 500 }),
    ],
    ["gateway page", () => new Response("<html></html>", { status: 504 })],
  ];
  const connection =
    /Verbindung wurde unterbrochen|Speichern fehlgeschlagen|bitte versuche es erneut/i;
  const entry = /nicht mehr verfügbar|abgeschlossene Woche|prüfe d/;

  it.each([...typed, ...untyped])(
    "names the connection, not the entry (%s)",
    async (_name, save) => {
      for (const [, answer] of disturbed) {
        database.mockImplementation(answer);
        const { message } = await save();
        expect(message).toMatch(connection);
        expect(message).not.toMatch(entry);
      }
    },
  );

  it("still names the entry when the database refuses it", async () => {
    const update = typed.find(([name]) => name === "event")![1];
    refuse("42501");
    expect((await update()).message).toContain("nicht mehr verfügbar");
    refuse("40001");
    expect((await update()).message).toContain("inzwischen geändert");
  });

  it("does not report checked notifications", async () => {
    database.mockImplementation(disturbed[0]![1]);
    expect((await checkNotifications()).status).toBe("error");
  });
});

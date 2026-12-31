// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
vi.mock("@/server/ai/home-data", () => ({
  // Never settles, so the preview stays suspended.
  loadHomeInsight: () => new Promise(() => {}),
}));
vi.mock("@/server/ai/provider", () => ({ aiConfig: () => null }));
// The preview forms import the server actions, which are server-only.
vi.mock("@/server/ai-actions", () => ({}));
import { HomeAiInsight } from "./ai-insight";

it("shows a loading status and keeps the area links while the preview loads", () => {
  const html = renderToString(
    <HomeAiInsight
      client={{} as SupabaseClient<Database>}
      query={{ month: "2026-09", goal_page: 0, insight: "month" }}
      now={new Date("2026-10-10T12:00:00Z")}
    />,
  );
  expect(html).toMatch(
    /<p [^>]*role="status"[^>]*>Deine Datenvorschau wird geladen …<\/p>/,
  );
  for (const [insight, label] of [
    ["month", "Meinen Monat einordnen"],
    ["plan", "Meine Woche einordnen"],
    ["goals", "Meine Ziele einordnen"],
  ])
    expect(html).toMatch(
      new RegExp(
        `<a href="[^"]*insight=${insight}#home-ai"[^>]*><span[^>]*>${label}</span>`,
      ),
    );
});

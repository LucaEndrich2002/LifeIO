// @vitest-environment node
import { expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/identity", () => ({
  requireIdentity: async () => ({ supabase: { rpc } }),
}));
import { checkNotifications } from "./notification-actions";

it.each([
  [0, "0 neue Hinweise gespeichert."],
  [1, "1 neuer Hinweis gespeichert."],
  [4, "4 neue Hinweise gespeichert."],
])("counts %i new notifications", async (data, text) => {
  rpc.mockResolvedValue({ data, error: null });
  expect((await checkNotifications()).message).toContain(text);
});

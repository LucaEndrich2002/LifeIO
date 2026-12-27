// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ row: vi.fn(), rpc: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/server/identity", () => {
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: mocks.row,
  };
  return {
    requireIdentity: async () => ({
      supabase: { from: () => query, rpc: mocks.rpc },
      user: { id: "test-user" },
    }),
  };
});
import { savePlan } from "./plan-actions";

const change = () => {
  const form = new FormData();
  for (const [name, value] of Object.entries({
    operation: "change",
    id: "11111111-1111-4111-8111-111111111111",
    new_id: "22222222-2222-4222-8222-222222222222",
    revision: "0",
    return_month: "2026-12",
    name: "Miete",
    amount: "950",
    month: "2026-12",
    end_month: "",
  }))
    form.set(name, value);
  return savePlan("fixed", { status: "idle" }, form);
};
const row = (revision: number) => ({
  data: {
    start_month: "2026-01-01",
    end_month: "2026-10-01",
    superseded_by: null,
    revision,
  },
  error: null,
});

describe("savePlan", () => {
  it("names the month when it is outside the period the person sees", async () => {
    mocks.row.mockResolvedValue(row(0));
    expect((await change()).errors).toHaveProperty("month");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("reports a conflict when the entry was ended elsewhere meanwhile", async () => {
    mocks.row.mockResolvedValue(row(1));
    mocks.rpc.mockResolvedValue({ error: { code: "40001" } });
    const state = await change();
    expect(state.message).toContain("inzwischen geändert");
    expect(state.errors).toBeUndefined();
  });
});

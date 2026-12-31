// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/identity", () => ({
  formIdentity: async () => ({ supabase: { rpc } }),
  sessionUnavailable: { status: "error", message: "Später." },
}));
import { setNoFixedCosts } from "./no-fixed-costs-actions";

const send = (stated?: string) => {
  const form = new FormData();
  if (stated !== undefined) form.set("stated", stated);
  return setNoFixedCosts({ status: "idle" }, form);
};
beforeEach(() => rpc.mockReset());

it.each([
  ["yes", true],
  ["no", false],
])("passes the statement on (%s)", async (stated, value) => {
  rpc.mockResolvedValue({ error: null });
  expect((await send(stated)).status).toBe("success");
  expect(rpc).toHaveBeenCalledExactlyOnceWith("set_no_fixed_costs", {
    p_stated: value,
  });
});

it("sends nothing for a form it does not know", async () => {
  for (const stated of ["maybe", "", undefined])
    expect((await send(stated)).status).toBe("error");
  expect(rpc).not.toHaveBeenCalled();
});

it("does not claim a refused statement was saved", async () => {
  rpc.mockResolvedValue({ error: { code: "42501" } });
  const state = await send("yes");
  expect(state.status).toBe("error");
  expect(state.message).toContain("nicht gespeichert");
});

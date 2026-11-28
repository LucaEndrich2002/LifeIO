import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({
  auth: { verifyOtp: vi.fn(), updateUser: vi.fn(), signOut: vi.fn() },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/supabase", () => ({
  createSupabaseServerClient: async () => client,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
import { confirmEmail } from "./auth-actions";

const form = (password = "victim password 1") => {
  const data = new FormData();
  data.set("email", "person@example.test");
  data.set("token", "123456");
  data.set("password", password);
  return data;
};

describe("confirmEmail", () => {
  beforeEach(() => {
    client.auth.verifyOtp.mockResolvedValue({ error: null });
    client.auth.updateUser.mockResolvedValue({ error: null });
    client.auth.signOut.mockResolvedValue({ error: null });
  });

  it("sets the password entered at confirmation, so a pre-registration cannot keep its own", async () => {
    await expect(confirmEmail({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/account",
    );
    expect(client.auth.verifyOtp).toHaveBeenCalledWith({
      email: "person@example.test",
      token: "123456",
      type: "signup",
    });
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: "victim password 1",
    });
  });

  it("accepts an unchanged password", async () => {
    client.auth.updateUser.mockResolvedValue({
      error: { code: "same_password" },
    });
    await expect(confirmEmail({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/account",
    );
  });

  it("signs out again when the password cannot be set", async () => {
    client.auth.updateUser.mockResolvedValue({ error: { code: "weak" } });
    const state = await confirmEmail({ status: "idle" }, form());
    expect(state.status).toBe("error");
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("requires a valid password before verifying the code", async () => {
    const state = await confirmEmail({ status: "idle" }, form("short"));
    expect(state.status).toBe("error");
    expect(client.auth.verifyOtp).not.toHaveBeenCalled();
  });
});

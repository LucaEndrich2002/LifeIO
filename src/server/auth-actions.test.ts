import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({
  auth: {
    verifyOtp: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    getUser: vi.fn(),
    signInWithPassword: vi.fn(),
  },
  rpc: vi.fn(),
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
import { confirmEmail, deleteAccount } from "./auth-actions";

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

  it("keeps the owner's session and asks for a new password when it cannot be set", async () => {
    client.auth.updateUser.mockResolvedValue({ error: { code: "weak" } });
    await expect(confirmEmail({ status: "idle" }, form())).rejects.toThrow(
      "redirect:/account/password",
    );
    expect(client.auth.signOut).not.toHaveBeenCalled();
  });

  it("requires a valid password before verifying the code", async () => {
    const state = await confirmEmail({ status: "idle" }, form("short"));
    expect(state.status).toBe("error");
    expect(client.auth.verifyOtp).not.toHaveBeenCalled();
  });
});

const deletion = (password = "current password") => {
  const data = new FormData();
  data.set("password", password);
  data.set("confirm", "on");
  return data;
};

describe("deleteAccount", () => {
  beforeEach(() => {
    client.auth.getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "person@example.test" } },
    });
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: "u1" } },
      error: null,
    });
    client.rpc.mockResolvedValue({ error: null });
    client.auth.signOut.mockResolvedValue({ error: null });
  });

  it("re-authenticates, deletes and signs out", async () => {
    await expect(deleteAccount({ status: "idle" }, deletion())).rejects.toThrow(
      "redirect:/auth/login?notice=account-deleted",
    );
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "person@example.test",
      password: "current password",
    });
    expect(client.rpc).toHaveBeenCalledWith("delete_own_account");
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("rejects a wrong password without deleting", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "invalid_credentials" },
    });
    const state = await deleteAccount({ status: "idle" }, deletion());
    expect(state.errors?.password).toBeDefined();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("does not blame the password for an Auth outage", async () => {
    client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: "over_request_rate_limit" },
    });
    const state = await deleteAccount({ status: "idle" }, deletion());
    expect(state.status).toBe("error");
    expect(state.errors).toBeUndefined();
    expect(client.rpc).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from "vitest";
import {
  deleteAccountSchema,
  isFreshCodeSession,
  loginSchema,
  newPasswordSchema,
  signupSchema,
  verificationSchema,
} from "@/domain/auth";

describe("account input validation", () => {
  it("normalizes email addresses without changing passwords", () => {
    expect(
      signupSchema.parse({
        email: " Person@Example.test ",
        password: "  long password  ",
      }),
    ).toEqual({ email: "person@example.test", password: "  long password  " });
  });
  // Supabase Auth refuses passwords of more than 72 bytes, not characters.
  it.each([
    ["short", false],
    ["x".repeat(72), true],
    ["x".repeat(73), false],
    ["ä".repeat(36), true],
    ["ä".repeat(37), false],
  ])("accepts only password lengths that Auth accepts: %s", (password, ok) => {
    expect(
      signupSchema.safeParse({ email: "person@example.test", password })
        .success,
    ).toBe(ok);
  });
  it("does not apply a new-password rule to a login attempt", () => {
    expect(
      loginSchema.safeParse({ email: "person@example.test", password: "old" })
        .success,
    ).toBe(true);
  });
  it.each(["12345", "1234567", "1e0000", "abcdef"])(
    "rejects malformed verification codes",
    (token) => {
      expect(
        verificationSchema.safeParse({ email: "person@example.test", token })
          .success,
      ).toBe(false);
    },
  );
  it("preserves leading zeroes in a verification code", () => {
    expect(
      verificationSchema.parse({
        email: "person@example.test",
        token: "012345",
      }).token,
    ).toBe("012345");
  });
  it("deletes an account only with the current password and explicit consent", () => {
    expect(
      deleteAccountSchema.safeParse({ password: "old", confirm: "on" }).success,
    ).toBe(true);
    expect(deleteAccountSchema.safeParse({ password: "old" }).success).toBe(
      false,
    );
    expect(
      deleteAccountSchema.safeParse({ password: "", confirm: "on" }).success,
    ).toBe(false);
  });
});

describe("password change", () => {
  it("asks for the current password only when the session needs it", () => {
    const password = "a new long password";
    expect(newPasswordSchema.safeParse({ password }).success).toBe(true);
    expect(
      newPasswordSchema.safeParse({ currentPassword: "old", password }).success,
    ).toBe(true);
    expect(
      newPasswordSchema.safeParse({ currentPassword: "", password }).success,
    ).toBe(false);
    for (const invalid of ["short", "x".repeat(129)])
      expect(
        newPasswordSchema.safeParse({
          currentPassword: "old",
          password: invalid,
        }).success,
      ).toBe(false);
  });
});

describe("isFreshCodeSession", () => {
  const now = 1_800_000_000;

  it("accepts a session from an e-mail code in the last 15 minutes", () => {
    expect(
      isFreshCodeSession([{ method: "otp", timestamp: now - 60 }], now),
    ).toBe(true);
    expect(
      isFreshCodeSession([{ method: "otp", timestamp: now - 15 * 60 }], now),
    ).toBe(true);
  });

  it("finds the code among later entries in any order", () => {
    // Supabase Auth lists the newest entry first.
    expect(
      isFreshCodeSession(
        [
          { method: "totp", timestamp: now - 10 },
          { method: "otp", timestamp: now - 60 },
        ],
        now,
      ),
    ).toBe(true);
  });

  it.each([
    ["a password sign-in", [{ method: "password", timestamp: now - 60 }]],
    [
      "a code session that also holds a password sign-in",
      [
        { method: "otp", timestamp: now - 60 },
        { method: "password", timestamp: now - 30 },
      ],
    ],
    [
      "an older code session",
      [{ method: "otp", timestamp: now - 15 * 60 - 1 }],
    ],
    [
      "a session that started with another method",
      [
        { method: "otp", timestamp: now - 30 },
        { method: "oauth", timestamp: now - 60 },
      ],
    ],
    ["the string format", ["otp"]],
    ["a missing timestamp", [{ method: "otp" }]],
    ["no entries", []],
    ["no claim", undefined],
  ])("fails closed for %s", (_name, amr) => {
    expect(isFreshCodeSession(amr, now)).toBe(false);
  });
});

import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .email("Bitte gib eine gültige E-Mail-Adresse ein.")
  .toLowerCase();
// Supabase Auth refuses more than 72 bytes; an umlaut takes two.
export const passwordSchema = z
  .string()
  .min(12, "Verwende mindestens 12 Zeichen.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Verwende höchstens 72 Zeichen. Umlaute und Emojis zählen mehrfach.",
  );
export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Bitte gib dein Passwort ein.").max(128),
});
export const emailFormSchema = z.object({ email: emailSchema });
export const deleteAccountSchema = z.object({
  password: loginSchema.shape.password,
  confirm: z.literal(
    "on",
    "Bitte bestätige, dass du dein Konto löschen willst.",
  ),
});
export const verificationSchema = z.object({
  email: emailSchema,
  token: z
    .string()
    .regex(/^\d{6}$/, "Gib den sechsstelligen Code aus der E-Mail ein."),
});
export const newPasswordSchema = z.object({
  currentPassword: loginSchema.shape.password.optional(),
  password: passwordSchema,
});
export const signupConfirmationSchema = verificationSchema.extend({
  password: passwordSchema,
});

const codeSessionWindowSeconds = 15 * 60;
const amrSchema = z
  .array(z.object({ method: z.string(), timestamp: z.number().int() }))
  .min(1);

/**
 * True for a session that started with an e-mail code (sign-up confirmation
 * or recovery; Supabase Auth records "otp") in the last 15 minutes and never
 * saw a password sign-in. The person cannot know a current password then.
 * Any other or unexpected `amr` claim counts as a normal session.
 */
export function isFreshCodeSession(amr: unknown, nowSeconds: number) {
  const entries = amrSchema.safeParse(amr);
  if (
    !entries.success ||
    entries.data.some((entry) => entry.method === "password")
  )
    return false;
  const first = entries.data.reduce((earliest, entry) =>
    entry.timestamp < earliest.timestamp ? entry : earliest,
  );
  return (
    first.method === "otp" &&
    first.timestamp >= nowSeconds - codeSessionWindowSeconds
  );
}

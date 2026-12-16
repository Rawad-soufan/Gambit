import { z } from "zod";

const email = z.string().trim().max(254).email("Enter a valid email address.").toLowerCase();
const password = z.string().min(1, "Enter your password.").max(72)
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Use a password of at most 72 UTF-8 bytes.");

export const loginInput = z.strictObject({ email, password });
export const registrationInput = loginInput.refine(({ password }) => password.length >= 8, {
  path: ["password"], message: "Use at least 8 characters.",
});
export const liftId = z.strictObject({ id: z.uuid("This lift ID is invalid.") });

export const liftInput = z.strictObject({
  exercise: z.enum(["squat", "bench", "deadlift"], "Choose squat, bench press, or deadlift."),
  weightKg: z.number().positive().max(500),
  sets: z.number().int().min(1).max(10),
  reps: z.number().int().min(1).max(10),
  date: z.iso.date("Enter a real date as YYYY-MM-DD.")
    .refine((value) => value <= new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), "The date cannot be in the future."),
  notes: z.string().trim().max(300, "Keep notes to 300 characters."),
});

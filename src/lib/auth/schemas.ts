import { z } from "zod";

const email = z
  .string({ error: "Enter a valid email address." })
  .trim()
  .toLowerCase()
  .max(254, "Enter a valid email address.")
  .pipe(z.email({ error: "Enter a valid email address." }));

const newPassword = z
  .string({ error: "Use at least 8 characters." })
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

export const signUpSchema = z.object({ email, password: newPassword });

export const signInSchema = z.object({
  email,
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password.").max(1024),
  next: z.string().max(2048).optional(),
});

export const emailSchema = z.object({ email });

export const updatePasswordSchema = z.object({ password: newPassword });

export type SignUpInput = z.input<typeof signUpSchema>;
export type SignInInput = z.input<typeof signInSchema>;
export type EmailInput = z.input<typeof emailSchema>;
export type UpdatePasswordInput = z.input<typeof updatePasswordSchema>;

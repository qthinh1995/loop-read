import type { z } from "zod";

export type ActionError =
  | "validation"
  | "rate_limited"
  | "unavailable"
  | "invalid_credentials"
  | "email_not_confirmed"
  | "unauthenticated"
  | "provider_unavailable";

export type ActionFailure = {
  ok: false;
  error: ActionError;
  fieldErrors?: Record<string, string>;
};

export type ActionResult<T = void> = { ok: true; data: T } | ActionFailure;

export function ok(): ActionResult<void>;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T | void> {
  return { ok: true, data };
}

export function fail(error: ActionError, fieldErrors?: Record<string, string>): ActionFailure {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

export function validationFailure(error: z.ZodError): ActionFailure {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    fieldErrors[field] ??= issue.message;
  }
  return fail("validation", fieldErrors);
}

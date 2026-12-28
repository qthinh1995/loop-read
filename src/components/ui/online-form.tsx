"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import type { ActionError, ActionFailure, ActionResult } from "@/actions/result";
import { Notice } from "./field";

const ERROR_MESSAGES: Record<ActionError, string> = {
  validation: "Please check the highlighted fields.",
  rate_limited: "Too many attempts. Please wait a few minutes and try again.",
  unavailable: "Something went wrong on our side. Please try again.",
  invalid_credentials: "The email or password is incorrect.",
  email_not_confirmed: "Please confirm your email address before signing in.",
  unauthenticated: "Your session has ended. Please sign in again.",
  provider_unavailable: "We couldn't check this key right now. Nothing was changed. Please try again.",
};

export const OFFLINE_MESSAGE = "You're offline. Your changes are still here. Reconnect and try again.";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useIsOnline() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

/**
 * Runs a Server Action only while online. Inputs stay in component state,
 * so a blocked submission keeps whatever the learner entered.
 */
export function useOnlineAction<T>(
  action: () => Promise<ActionResult<T>>,
  options: {
    onSuccess?: (data: T) => void;
    onFailure?: (failure: ActionFailure) => void;
    onSettled?: () => void;
  } = {},
) {
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<ActionFailure | null>(null);
  const [offline, setOffline] = useState(false);
  const [networkFailed, setNetworkFailed] = useState(false);
  const online = useIsOnline();

  function run() {
    setFailure(null);
    setNetworkFailed(false);
    if (!navigator.onLine) {
      setOffline(true);
      return;
    }
    setOffline(false);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result) return;
        options.onSettled?.();
        if (result.ok) {
          options.onSuccess?.(result.data);
        } else {
          setFailure(result);
          options.onFailure?.(result);
        }
      } catch (error) {
        unstable_rethrow(error);
        if (!navigator.onLine || error instanceof TypeError) {
          setOffline(true);
          setNetworkFailed(navigator.onLine);
        } else {
          options.onSettled?.();
          setFailure({ ok: false, error: "unavailable" });
        }
      }
    });
  }

  return {
    run,
    pending,
    failure,
    fieldErrors: failure?.fieldErrors ?? {},
    offline: offline && (!online || networkFailed),
  };
}

export function FormStatus({
  failure,
  offline,
  messages,
}: {
  failure: ActionFailure | null;
  offline: boolean;
  messages?: Partial<Record<ActionError, string>>;
}) {
  if (offline) return <Notice>{OFFLINE_MESSAGE}</Notice>;
  if (!failure) return null;
  if (failure.error === "validation" && failure.fieldErrors && !failure.fieldErrors.form) return null;
  return (
    <Notice tone="error">
      {failure.fieldErrors?.form ?? messages?.[failure.error] ?? ERROR_MESSAGES[failure.error]}
    </Notice>
  );
}

export function OnlineForm({
  onSubmit,
  children,
  className = "gap-4",
  label,
}: {
  onSubmit: () => void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }
  return (
    <form
      noValidate
      aria-label={label}
      onSubmit={handleSubmit}
      className={`flex flex-col ${className}`}
    >
      {children}
    </form>
  );
}

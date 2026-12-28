"use client";

import { signInWithGoogle } from "@/actions/oauth";
import { Button } from "@/components/ui/button";
import { FormStatus, useOnlineAction } from "@/components/ui/online-form";

export function GoogleButton() {
  const action = useOnlineAction(() => signInWithGoogle());
  return (
    <div className="flex flex-col gap-3">
      <Button variant="secondary" onClick={action.run} disabled={action.pending}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
          <path
            fill="currentColor"
            d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1a5.98 5.98 0 0 1 0-11.96c1.82 0 3.04.78 3.74 1.45l2.55-2.46C16.65 3.68 14.53 2.75 12 2.75a9.25 9.25 0 1 0 0 18.5c5.34 0 8.88-3.75 8.88-9.04 0-.6-.07-1.07-.15-1.11Z"
          />
        </svg>
        Continue with Google
      </Button>
      <FormStatus
        failure={action.failure}
        offline={action.offline}
        messages={{ unavailable: "Google sign-in is unavailable right now. Please try again." }}
      />
      <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}

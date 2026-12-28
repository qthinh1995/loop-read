"use client";

import { useState } from "react";
import { signIn } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, OnlineForm, useOnlineAction } from "@/components/ui/online-form";
import { ResendConfirmationButton } from "./resend-confirmation";

export function SignInForm({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const action = useOnlineAction(() => signIn({ email, password, next }), {
    onFailure: (failure) => {
      if (failure.error !== "validation") setPassword("");
    },
  });

  return (
    <div className="flex flex-col gap-3">
      <OnlineForm onSubmit={action.run}>
        <FormStatus
          failure={action.failure}
          offline={action.offline}
          messages={{ rate_limited: "Too many sign-in attempts. Please try again in 15 minutes." }}
        />
        <Field id="email" label="Email" error={action.fieldErrors.email}>
          {(control) => (
            <Input
              {...control}
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          )}
        </Field>
        <Field id="password" label="Password" error={action.fieldErrors.password}>
          {(control) => (
            <Input
              {...control}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" disabled={action.pending}>
          {action.pending ? "Signing in…" : "Sign in"}
        </Button>
      </OnlineForm>
      {action.failure?.error === "email_not_confirmed" && <ResendConfirmationButton email={email} />}
    </div>
  );
}

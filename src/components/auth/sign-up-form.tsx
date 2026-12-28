"use client";

import { useState } from "react";
import { signUp } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, OnlineForm, useOnlineAction } from "@/components/ui/online-form";

export function SignUpForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const action = useOnlineAction(() => signUp({ email, password }), {
    onFailure: (failure) => {
      if (failure.error !== "validation") setPassword("");
    },
  });

  return (
    <OnlineForm onSubmit={action.run}>
      <FormStatus failure={action.failure} offline={action.offline} />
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
      <Field id="password" label="Password" hint="At least 8 characters." error={action.fieldErrors.password}>
        {(control) => (
          <Input
            {...control}
            type="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
      </Field>
      <Button type="submit" disabled={action.pending}>
        {action.pending ? "Creating account…" : "Create account"}
      </Button>
    </OnlineForm>
  );
}

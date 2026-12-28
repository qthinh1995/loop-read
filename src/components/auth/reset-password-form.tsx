"use client";

import { useState } from "react";
import { updatePassword } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, OnlineForm, useOnlineAction } from "@/components/ui/online-form";

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const action = useOnlineAction(() => updatePassword({ password }));

  return (
    <OnlineForm onSubmit={action.run}>
      <FormStatus failure={action.failure} offline={action.offline} />
      <Field
        id="password"
        label="New password"
        hint="At least 8 characters."
        error={action.fieldErrors.password}
      >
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
        Save new password
      </Button>
    </OnlineForm>
  );
}

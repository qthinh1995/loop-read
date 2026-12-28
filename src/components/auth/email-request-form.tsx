"use client";

import { useState } from "react";
import { requestPasswordReset, resendConfirmation } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, OnlineForm, useOnlineAction } from "@/components/ui/online-form";
import { RESEND_SENT } from "./resend-confirmation";

const REQUESTS = {
  confirmation: {
    action: resendConfirmation,
    submit: "Resend confirmation email",
    sent: RESEND_SENT,
  },
  reset: {
    action: requestPasswordReset,
    submit: "Send reset link",
    sent: "If an account exists for that address, a reset link is on its way.",
  },
};

export function EmailRequestForm({ kind }: { kind: keyof typeof REQUESTS }) {
  const request = REQUESTS[kind];
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const action = useOnlineAction(() => request.action({ email }), {
    onSuccess: () => setSent(true),
    onFailure: () => setSent(false),
  });

  return (
    <OnlineForm onSubmit={action.run}>
      {sent && <Notice tone="success">{request.sent}</Notice>}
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
      <Button type="submit" disabled={action.pending}>
        {request.submit}
      </Button>
    </OnlineForm>
  );
}

"use client";

import { useState } from "react";
import { resendConfirmation } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/field";
import { FormStatus, useOnlineAction } from "@/components/ui/online-form";

export const RESEND_SENT = "If that address is waiting for confirmation, a new confirmation email is on its way.";

export function ResendConfirmationButton({ email }: { email: string }) {
  const [sent, setSent] = useState(false);
  const action = useOnlineAction(() => resendConfirmation({ email }), {
    onSuccess: () => setSent(true),
  });
  return (
    <div className="flex flex-col gap-2">
      {sent && <Notice tone="success">{RESEND_SENT}</Notice>}
      <FormStatus failure={action.failure} offline={action.offline} />
      <Button variant="secondary" onClick={action.run} disabled={action.pending}>
        Resend confirmation email
      </Button>
    </div>
  );
}

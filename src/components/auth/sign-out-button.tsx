"use client";

import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormStatus, useOnlineAction } from "@/components/ui/online-form";

export function SignOutButton() {
  const action = useOnlineAction(() => signOut());
  return (
    <div className="flex flex-col items-start gap-2">
      <FormStatus failure={action.failure} offline={action.offline} />
      <Button variant="secondary" onClick={action.run} disabled={action.pending}>
        Sign out
      </Button>
    </div>
  );
}

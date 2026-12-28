"use client";

import { useRef, useState } from "react";
import { removeApiKey, saveApiKey } from "@/actions/api-key";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, OnlineForm, useOnlineAction } from "@/components/ui/online-form";
import type { ApiKeyStatus, ApiKeyView } from "@/lib/ai/key-store";
import { KeyStatusBadge } from "./key-status-badge";

const GUIDANCE: Record<ApiKeyStatus, string> = {
  active: "AI actions use your personal key.",
  invalid: "Google rejected this key. Replace or remove it to use AI features again.",
  quota_exceeded: "This key has reached its limit. Free AI actions are used in the meantime.",
};

export function ApiKeyForm({ initial }: { initial: ApiKeyView }) {
  const [view, setView] = useState(initial);
  const [apiKey, setApiKey] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  const save = useOnlineAction(() => saveApiKey({ apiKey }), {
    onSuccess: (next) => {
      setView(next);
      setApiKey("");
    },
    onFailure: (failure) => {
      if (failure.error !== "validation") setApiKey("");
    },
  });
  const remove = useOnlineAction(() => removeApiKey(), {
    onSuccess: (next) => {
      setView(next);
      dialog.current?.close();
    },
  });

  const busy = save.pending || remove.pending;

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite" className="flex flex-col gap-1">
        {view.configured ? (
          <>
            <p className="flex items-center gap-2">
              <span className="text-sm font-medium">Personal key</span>{" "}
              <KeyStatusBadge status={view.status} />
            </p>
            <p className="text-sm text-muted">{GUIDANCE[view.status]}</p>
          </>
        ) : (
          <p className="text-sm text-muted">No personal key saved. AI actions use your free daily allowance.</p>
        )}
      </div>

      <OnlineForm label="Personal AI key" onSubmit={save.run}>
        <Field
          id="api-key"
          label="Gemini API key"
          hint="Create one in Google AI Studio. It's stored encrypted and never shown again."
          error={save.fieldErrors.apiKey}
        >
          {(control) => (
            <Input
              {...control}
              type="password"
              autoComplete="off"
              spellCheck={false}
              data-1p-ignore
              data-lpignore="true"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
            />
          )}
        </Field>
        <FormStatus
          failure={save.failure}
          offline={save.offline}
          messages={{ rate_limited: "Too many key checks. Please try again in 10 minutes." }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            {save.pending ? "Checking key…" : view.configured ? "Replace key" : "Save key"}
          </Button>
          {view.configured && (
            <Button variant="secondary" disabled={busy} onClick={() => dialog.current?.showModal()}>
              Remove key
            </Button>
          )}
        </div>
      </OnlineForm>

      <dialog
        ref={dialog}
        aria-labelledby="remove-key-title"
        className="card m-auto w-[calc(100%-2.5rem)] max-w-form text-ink backdrop:bg-ink/40"
      >
        <div className="flex flex-col gap-4">
          <h3 id="remove-key-title" className="text-lg">
            Remove your personal key?
          </h3>
          <p className="text-sm text-muted">
            The key will be permanently deleted. AI actions will use your free daily allowance.
          </p>
          <FormStatus failure={remove.failure} offline={remove.offline} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove.run} disabled={remove.pending}>
              Remove
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

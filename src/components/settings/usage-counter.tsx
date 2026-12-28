"use client";

import { useSyncExternalStore } from "react";
import type { UsageView } from "@/lib/ai/quota";

const noop = () => () => undefined;

export function UsageCounter({ usage }: { usage: UsageView }) {
  const resetTime = useSyncExternalStore(
    noop,
    () =>
      new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", weekday: "short" }).format(
        new Date(usage.resetsAt),
      ),
    () => "00:00 UTC",
  );
  const exhausted = usage.used >= usage.limit;

  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium">{`${usage.used}/${usage.limit} free AI actions used today`}</p>
      <div
        role="progressbar"
        aria-label="Free AI actions used today"
        aria-valuemin={0}
        aria-valuemax={Math.max(usage.limit, 1)}
        aria-valuenow={Math.min(usage.used, Math.max(usage.limit, 1))}
        className="h-2 w-full overflow-hidden rounded-full bg-sunken"
      >
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${usage.limit > 0 ? Math.min(100, (usage.used / usage.limit) * 100) : 100}%` }}
        />
      </div>
      <p data-testid="usage-reset" className="text-sm text-muted">
        {`Resets ${resetTime}.${exhausted ? " Add a personal key to keep using AI features." : ""}`}
      </p>
    </div>
  );
}

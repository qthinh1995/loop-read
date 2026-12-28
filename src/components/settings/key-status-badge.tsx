import type { ApiKeyStatus } from "@/lib/ai/key-store";

const BADGES: Record<ApiKeyStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success-soft text-success" },
  invalid: { label: "Invalid Key", className: "bg-danger-soft text-danger" },
  quota_exceeded: { label: "Quota Exceeded", className: "bg-warning-soft text-warning" },
};

export function KeyStatusBadge({ status }: { status: ApiKeyStatus }) {
  const badge = BADGES[status];
  return (
    <span
      data-testid="key-status"
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

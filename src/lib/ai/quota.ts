import "server-only";
import { adminRpc, DatabaseError } from "@/lib/supabase/admin";

export type AiOrigin = "user" | "automatic";

export type UsageView = {
  used: number;
  limit: number;
  resetsAt: string;
};

export type Reservation =
  | { ok: true; reservationId: string }
  | { ok: false; reason: "user_limit" | "platform_limit"; resetsAt: string };

const iso = (value: string) => new Date(value).toISOString();

export async function reserveFreeAction(
  userId: string,
  action: string,
  origin: AiOrigin,
): Promise<Reservation> {
  const [row] = await adminRpc<
    { reservation_id: string | null; refusal: "user_limit" | "platform_limit" | null; resets_at: string }[]
  >("reserve_free_action", { p_user_id: userId, p_action: action, p_origin: origin });
  if (row?.reservation_id) return { ok: true, reservationId: row.reservation_id };
  if (row?.refusal) return { ok: false, reason: row.refusal, resetsAt: iso(row.resets_at) };
  throw new DatabaseError("reserve_free_action");
}

export async function commitFreeAction(reservationId: string): Promise<void> {
  await adminRpc<void>("commit_free_action", { p_reservation_id: reservationId });
}

export async function releaseFreeAction(reservationId: string): Promise<void> {
  await adminRpc<void>("release_free_action", { p_reservation_id: reservationId });
}

export async function getUsage(userId: string): Promise<UsageView> {
  const [row] = await adminRpc<{ used: number; limit: number; resets_at: string }[]>("get_usage", {
    p_user_id: userId,
  });
  if (!row) throw new DatabaseError("get_usage");
  return { used: row.used, limit: row.limit, resetsAt: iso(row.resets_at) };
}

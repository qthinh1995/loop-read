import "server-only";
import { createHmac } from "node:crypto";
import { getEnv } from "@/lib/env";
import { adminRpc } from "@/lib/supabase/admin";

export type ThrottleBucket = "sign_in_email" | "sign_in_ip" | "key_check";

export function hashThrottleSubject(bucket: ThrottleBucket, subject: string): string {
  return createHmac("sha256", Buffer.from(getEnv().THROTTLE_HASH_SECRET, "base64"))
    .update(`${bucket}:${subject.trim().toLowerCase()}`)
    .digest("hex");
}

function args(bucket: ThrottleBucket, subject: string) {
  return { p_bucket: bucket, p_subject_hash: hashThrottleSubject(bucket, subject) };
}

export async function isThrottled(bucket: ThrottleBucket, subject: string): Promise<boolean> {
  return (await adminRpc<boolean>("check_throttle", args(bucket, subject))) === true;
}

export async function recordThrottleEvent(bucket: ThrottleBucket, subject: string): Promise<void> {
  await adminRpc<void>("record_throttle_event", args(bucket, subject));
}

export async function clearThrottle(bucket: ThrottleBucket, subject: string): Promise<void> {
  await adminRpc<void>("clear_throttle", args(bucket, subject));
}

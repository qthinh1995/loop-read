import "server-only";
import { cache } from "react";
import { DatabaseError } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CefrLevel, LookupOption, Profile, ProfileOptions, ProfileValues } from "./schemas";

type ProfileRow = {
  target_level: CefrLevel;
  native_language: string;
  onboarded_at: string;
  updated_at: string;
};

function toProfile(row: ProfileRow, topics: string[]): Profile {
  return {
    targetLevel: row.target_level,
    nativeLanguage: row.native_language,
    topics,
    onboardedAt: row.onboarded_at,
    updatedAt: row.updated_at,
  };
}

export const getProfile = cache(async (userId: string): Promise<Profile | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("target_level, native_language, onboarded_at, updated_at, profile_topics(topic_code)")
    .eq("user_id", userId)
    .maybeSingle<ProfileRow & { profile_topics: { topic_code: string }[] }>();
  if (error) throw new DatabaseError("get_profile", error.code);
  if (!data) return null;
  return toProfile(
    data,
    data.profile_topics.map((topic) => topic.topic_code),
  );
});

export async function getProfileOptions(): Promise<ProfileOptions> {
  const supabase = await createSupabaseServerClient();
  const read = async (table: "topics" | "native_languages") => {
    const { data, error } = await supabase
      .from(table)
      .select("code, label")
      .eq("is_active", true)
      .order("sort_order")
      .returns<LookupOption[]>();
    if (error) throw new DatabaseError(`get_${table}`, error.code);
    return data;
  };
  const [topics, languages] = await Promise.all([read("topics"), read("native_languages")]);
  return { topics, languages };
}

export class InvalidProfileError extends Error {}

export async function saveProfileRecord(values: ProfileValues): Promise<Profile> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("save_profile", {
    p_target_level: values.targetLevel,
    p_native_language: values.nativeLanguage,
    p_topics: values.topics,
  });
  if (error) {
    if (error.code === "22023") throw new InvalidProfileError(error.message);
    throw new DatabaseError("save_profile", error.code);
  }
  return toProfile(data as ProfileRow, values.topics);
}

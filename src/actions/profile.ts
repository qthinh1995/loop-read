"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { logger } from "@/lib/logger";
import { InvalidProfileError, saveProfileRecord } from "@/lib/profile/repository";
import { profileSchema, type Profile, type ProfileInput } from "@/lib/profile/schemas";
import { fail, ok, validationFailure, type ActionResult } from "./result";

export async function saveProfile(input: ProfileInput): Promise<ActionResult<Profile>> {
  const user = await getCurrentUser();
  if (!user) return fail("unauthenticated");
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  try {
    const profile = await saveProfileRecord(parsed.data);
    revalidatePath("/", "layout");
    return ok(profile);
  } catch (error) {
    if (error instanceof InvalidProfileError) {
      if (error.message.includes("language")) {
        return fail("validation", { nativeLanguage: "Choose a language from the list." });
      }
      return fail("validation", { topics: "Choose topics from the list." });
    }
    logger.error({ event: "profile.save", accountId: user.id, outcome: "unavailable" });
    return fail("unavailable");
  }
}

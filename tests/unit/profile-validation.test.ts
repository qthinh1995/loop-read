import { describe, expect, it } from "vitest";
import { CEFR_LEVELS, profileSchema } from "@/lib/profile/schemas";

const valid = { targetLevel: "B1", nativeLanguage: "vi", topics: ["technology", "travel"] };

function fields(input: unknown) {
  const result = profileSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
}

describe("profileSchema", () => {
  it("accepts every CEFR level", () => {
    expect(CEFR_LEVELS).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
    for (const targetLevel of CEFR_LEVELS) {
      expect(profileSchema.safeParse({ ...valid, targetLevel }).success).toBe(true);
    }
  });

  it("rejects an unknown or missing level", () => {
    expect(fields({ ...valid, targetLevel: "D1" })).toEqual(["targetLevel"]);
    expect(fields({ ...valid, targetLevel: "" })).toEqual(["targetLevel"]);
  });

  it("rejects a missing language and English", () => {
    expect(fields({ ...valid, nativeLanguage: "" })).toEqual(["nativeLanguage"]);
    expect(fields({ ...valid, nativeLanguage: "en" })).toEqual(["nativeLanguage"]);
  });

  it("requires at least one topic", () => {
    expect(fields({ ...valid, topics: [] })).toEqual(["topics"]);
  });

  it("removes duplicate topics", () => {
    expect(profileSchema.parse({ ...valid, topics: ["music", "music"] }).topics).toEqual(["music"]);
  });
});

import { z } from "zod";

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const profileSchema = z.object({
  targetLevel: z.enum(CEFR_LEVELS, { error: "Choose a target level." }),
  nativeLanguage: z
    .string({ error: "Choose your native language." })
    .regex(/^[a-z]{2}$/, "Choose your native language.")
    .refine((code) => code !== "en", "Choose your native language."),
  topics: z
    .array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Choose topics from the list."), {
      error: "Choose at least one topic.",
    })
    .min(1, "Choose at least one topic.")
    .max(100, "Choose topics from the list.")
    .transform((topics) => [...new Set(topics)]),
});

export type ProfileInput = z.input<typeof profileSchema>;
export type ProfileValues = z.output<typeof profileSchema>;

export type Profile = ProfileValues & { onboardedAt: string; updatedAt: string };
export type LookupOption = { code: string; label: string };
export type ProfileOptions = { topics: LookupOption[]; languages: LookupOption[] };

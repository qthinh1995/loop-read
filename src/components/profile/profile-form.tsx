"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProfile } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Field, FieldError, Notice } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { FormStatus, OnlineForm, useOnlineAction } from "@/components/ui/online-form";
import { CEFR_LEVELS, type CefrLevel, type ProfileOptions, type ProfileValues } from "@/lib/profile/schemas";

const choiceClass =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-control bg-surface px-3 py-2 text-sm transition-colors duration-150 has-checked:border-accent has-checked:bg-sunken has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

export function ProfileForm({
  options,
  initial,
  mode,
}: {
  options: ProfileOptions;
  initial?: ProfileValues;
  mode: "onboarding" | "settings";
}) {
  const router = useRouter();
  const [targetLevel, setTargetLevel] = useState<CefrLevel | "">(initial?.targetLevel ?? "");
  const [nativeLanguage, setNativeLanguage] = useState(
    options.languages.some((language) => language.code === initial?.nativeLanguage)
      ? initial!.nativeLanguage
      : "",
  );
  const [topics, setTopics] = useState<string[]>(
    initial?.topics.filter((code) => options.topics.some((topic) => topic.code === code)) ?? [],
  );
  const [saved, setSaved] = useState(false);

  const action = useOnlineAction(
    () => saveProfile({ targetLevel: targetLevel as CefrLevel, nativeLanguage, topics }),
    {
      onSuccess: () => {
        if (mode === "onboarding") router.replace("/");
        else setSaved(true);
      },
    },
  );

  function toggleTopic(code: string, checked: boolean) {
    setSaved(false);
    setTopics((current) => (checked ? [...current, code] : current.filter((topic) => topic !== code)));
  }

  const { fieldErrors } = action;

  return (
    <OnlineForm
      label="Learning profile"
      className="gap-6"
      onSubmit={() => {
        setSaved(false);
        action.run();
      }}
    >
      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={fieldErrors.targetLevel ? "target-level-error" : undefined}
      >
        <legend className="mb-2 text-sm font-medium">Target English level</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CEFR_LEVELS.map((level) => (
            <label key={level} className={`${choiceClass} justify-center`}>
              <input
                type="radio"
                name="targetLevel"
                value={level}
                checked={targetLevel === level}
                onChange={() => {
                  setSaved(false);
                  setTargetLevel(level);
                }}
                className="accent-accent"
              />
              {level}
            </label>
          ))}
        </div>
        {fieldErrors.targetLevel && <FieldError id="target-level-error">{fieldErrors.targetLevel}</FieldError>}
      </fieldset>

      <Field id="native-language" label="Native language" error={fieldErrors.nativeLanguage}>
        {(control) => (
          <Select
            {...control}
            name="nativeLanguage"
            value={nativeLanguage}
            onChange={(event) => {
              setSaved(false);
              setNativeLanguage(event.target.value);
            }}
          >
            <option value="">Select a language</option>
            {options.languages.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={fieldErrors.topics ? "topics-error" : "topics-hint"}
      >
        <legend className="mb-1 text-sm font-medium">Topics you enjoy</legend>
        <p id="topics-hint" className="text-sm text-muted">
          Choose one or more.
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {options.topics.map((topic) => (
            <label key={topic.code} className={choiceClass}>
              <input
                type="checkbox"
                name="topics"
                value={topic.code}
                checked={topics.includes(topic.code)}
                onChange={(event) => toggleTopic(topic.code, event.target.checked)}
                className="accent-accent"
              />
              {topic.label}
            </label>
          ))}
        </div>
        {fieldErrors.topics && <FieldError id="topics-error">{fieldErrors.topics}</FieldError>}
      </fieldset>

      <FormStatus failure={action.failure} offline={action.offline} />
      {saved && <Notice tone="success">Profile saved.</Notice>}
      <Button type="submit" disabled={action.pending} className="self-start">
        {action.pending ? "Saving…" : mode === "onboarding" ? "Start reading" : "Save profile"}
      </Button>
    </OnlineForm>
  );
}

"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FieldWrapper } from "@/components/tools/fields/FieldWrapper";
import {
  deleteCompanyProfile,
  saveCompanyProfile,
  type CompanyProfileFormState,
} from "@/app/(auth)/profile/actions";
import {
  PRIMARY_CHANNEL_SLUGS,
  type PrimaryChannelSlug,
} from "@/lib/company-profiles/channels";
import { WebsiteAutofill } from "./WebsiteAutofill";
import { useMessages } from "@/components/providers/LocaleProvider";
import type { SuggestedProfile } from "@/lib/profile-autofill/extractProfile";

export interface CompanyProfileFormValues {
  id: string;
  name: string;
  niche: string;
  toneOfVoice: string;
  targetAudience: string;
  usp: string;
  websiteUrl: string;
  forbiddenWords: string;
  examplePosts: string;
  primaryChannels: string[];
}

const initialState: CompanyProfileFormState = { error: null, success: false };

function SubmitButton() {
  const t = useMessages();
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? t.common.saving : t.common.save}
    </Button>
  );
}

type TextFieldName = Exclude<keyof CompanyProfileFormValues, "id" | "primaryChannels">;

const TEXT_FIELDS: TextFieldName[] = [
  "name",
  "niche",
  "toneOfVoice",
  "targetAudience",
  "usp",
  "websiteUrl",
  "forbiddenWords",
  "examplePosts",
];

const AUTOFILL_FIELDS: (keyof SuggestedProfile)[] = [
  "name",
  "niche",
  "toneOfVoice",
  "targetAudience",
  "usp",
  "websiteUrl",
];

export function CompanyProfileForm({
  initialProfile,
  hasExistingClients = false,
}: {
  initialProfile: CompanyProfileFormValues | null;
  hasExistingClients?: boolean;
}) {
  const t = useMessages();
  const router = useRouter();
  const [state, formAction] = useActionState(saveCompanyProfile, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [formKey, setFormKey] = useState(0);
  const [overrides, setOverrides] = useState<Partial<Record<TextFieldName, string>>>({});
  const [selectedChannels, setSelectedChannels] = useState<string[]>(
    initialProfile?.primaryChannels ?? [],
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDeleteTransition] = useTransition();

  const wasNew = !initialProfile?.id;
  useEffect(() => {
    if (state.success && wasNew) {
      router.replace("/profile");
      router.refresh();
    }
  }, [state.success, wasNew, router]);

  const valueOf = (name: TextFieldName) =>
    overrides[name] ?? initialProfile?.[name] ?? "";

  function typedValues() {
    const current = formRef.current ? new FormData(formRef.current) : null;
    const values: Partial<Record<TextFieldName, string>> = {};
    for (const name of TEXT_FIELDS) {
      const typed = current?.get(name);
      values[name] = typeof typed === "string" ? typed : valueOf(name);
    }
    return values;
  }

  function applySuggestions(suggested: SuggestedProfile) {
    const typed = typedValues();
    const next: Partial<Record<TextFieldName, string>> = { ...typed };
    for (const name of AUTOFILL_FIELDS) {
      next[name] = suggested[name] || typed[name];
    }
    setOverrides(next);
    setFormKey((key) => key + 1);
  }

  function toggleChannel(channel: PrimaryChannelSlug) {
    setSelectedChannels((current) =>
      current.includes(channel)
        ? current.filter((item) => item !== channel)
        : [...current, channel],
    );
  }

  function handleDelete() {
    if (!initialProfile?.id) return;
    if (!window.confirm(t.profile.confirmDeleteClient(initialProfile.name))) return;
    setDeleteError(null);
    startDeleteTransition(async () => {
      const result = await deleteCompanyProfile(initialProfile.id);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      router.replace("/profile");
      router.refresh();
    });
  }

  return (
    <Card className="space-y-6">
      {!initialProfile && hasExistingClients && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200 pb-4">
          <p className="text-sm font-medium text-ink-950">
            {t.profile.creatingNewClient}
          </p>
          <Link
            href="/profile"
            className={buttonClasses("secondary", "px-3 py-1.5 text-xs")}
          >
            {t.profile.cancelNewClient}
          </Link>
        </div>
      )}

      <WebsiteAutofill
        defaultUrl={initialProfile?.websiteUrl ?? ""}
        onFill={applySuggestions}
      />

      <form
        key={formKey}
        ref={formRef}
        action={formAction}
        onSubmit={() => setOverrides(typedValues())}
        className="space-y-6"
      >
        {initialProfile?.id && (
          <input type="hidden" name="id" value={initialProfile.id} />
        )}

        <div className="space-y-4">
          <FieldWrapper label={t.profile.companyName} required htmlFor="profile-name">
            <Input
              id="profile-name"
              name="name"
              defaultValue={valueOf("name")}
              required
              maxLength={200}
            />
          </FieldWrapper>

          <FieldWrapper label={t.profile.niche} htmlFor="profile-niche">
            <Input
              id="profile-niche"
              name="niche"
              defaultValue={valueOf("niche")}
              maxLength={200}
            />
          </FieldWrapper>

          <FieldWrapper
            label={t.profile.tone}
            helpText={t.profile.toneHelp}
            htmlFor="profile-toneOfVoice"
          >
            <Input
              id="profile-toneOfVoice"
              name="toneOfVoice"
              defaultValue={valueOf("toneOfVoice")}
              maxLength={200}
            />
          </FieldWrapper>

          <FieldWrapper label={t.profile.audience} htmlFor="profile-targetAudience">
            <Textarea
              id="profile-targetAudience"
              name="targetAudience"
              defaultValue={valueOf("targetAudience")}
              maxLength={500}
              rows={3}
            />
          </FieldWrapper>

          <FieldWrapper label={t.profile.usp} htmlFor="profile-usp">
            <Textarea
              id="profile-usp"
              name="usp"
              defaultValue={valueOf("usp")}
              maxLength={500}
              rows={3}
            />
          </FieldWrapper>

          <FieldWrapper label={t.profile.website} htmlFor="profile-websiteUrl">
            <Input
              id="profile-websiteUrl"
              name="websiteUrl"
              defaultValue={valueOf("websiteUrl")}
              maxLength={300}
            />
          </FieldWrapper>
        </div>

        <section className="space-y-4 border-t border-ink-200 pt-6">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-ink-950">
              {t.profile.brandBrainTitle}
            </h2>
            <p className="text-sm text-ink-600">{t.profile.brandBrainLead}</p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ink-950">
              {t.profile.primaryChannels}
            </legend>
            <p className="text-xs text-ink-600">{t.profile.primaryChannelsHelp}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {PRIMARY_CHANNEL_SLUGS.map((slug) => {
                const checked = selectedChannels.includes(slug);
                return (
                  <label
                    key={slug}
                    className={
                      checked
                        ? "inline-flex cursor-pointer items-center gap-2 rounded-md border border-accent bg-accent-subtle px-3 py-1.5 text-xs font-semibold text-accent focus-within:ring-2 focus-within:ring-accent"
                        : "inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink-200 bg-surface px-3 py-1.5 text-xs font-medium text-ink-800 focus-within:ring-2 focus-within:ring-accent hover:bg-ink-50"
                    }
                  >
                    <input
                      type="checkbox"
                      name="primaryChannels"
                      value={slug}
                      checked={checked}
                      onChange={() => toggleChannel(slug)}
                      className="h-3.5 w-3.5 rounded border-ink-400 accent-accent"
                    />
                    <span>{t.profile.channels[slug]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <FieldWrapper
            label={t.profile.forbiddenWords}
            helpText={t.profile.forbiddenWordsHelp}
            htmlFor="profile-forbiddenWords"
          >
            <Textarea
              id="profile-forbiddenWords"
              name="forbiddenWords"
              defaultValue={valueOf("forbiddenWords")}
              placeholder={t.profile.forbiddenWordsPlaceholder}
              maxLength={1000}
              rows={3}
            />
          </FieldWrapper>

          <FieldWrapper
            label={t.profile.examplePosts}
            helpText={t.profile.examplePostsHelp}
            htmlFor="profile-examplePosts"
          >
            <Textarea
              id="profile-examplePosts"
              name="examplePosts"
              defaultValue={valueOf("examplePosts")}
              placeholder={t.profile.examplePostsPlaceholder}
              maxLength={3000}
              rows={6}
            />
          </FieldWrapper>
        </section>

        {(state.error ?? deleteError) && (
          <p className="text-sm text-danger">{state.error ?? deleteError}</p>
        )}
        {state.success && <p className="text-sm text-success">{t.common.saved}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SubmitButton />
          {initialProfile?.id && (
            <Button
              type="button"
              variant="secondary"
              disabled={deleting}
              onClick={handleDelete}
              className="text-danger hover:text-danger"
            >
              {deleting ? t.profile.deletingClient : t.profile.deleteClient}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useMessages } from "@/components/providers/LocaleProvider";
import type { CampaignDaysCount, CampaignLanguage } from "@/lib/agent/schemas";

export function CampaignGeneratorForm({
  defaultLanguage,
  defaultChannels = [],
  initialGoal = "",
}: {
  defaultLanguage: CampaignLanguage;
  defaultChannels?: string[];
  /** Pre-filled from `/campaigns?goal=…` (the homepage quick-start). */
  initialGoal?: string;
}) {
  const t = useMessages();
  const router = useRouter();
  // Reuse after an ambiguous network response. The server also binds it to the input.
  const submissionId = useRef<string | null>(null);
  const [goal, setGoal] = useState(initialGoal);
  const [daysCount, setDaysCount] = useState<CampaignDaysCount>(7);
  const [language, setLanguage] = useState<CampaignLanguage>(defaultLanguage);
  const [loading, setLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) {
      setStepIndex(0);
      return;
    }
    const timer1 = setTimeout(() => setStepIndex(1), 2200);
    const timer2 = setTimeout(() => setStepIndex(2), 7500);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [loading]);

  const stepMessages = [
    t.campaigns.stepContext,
    t.campaigns.stepProducer,
    t.campaigns.stepEditor,
  ] as const;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedGoal = goal.trim();
    if (!trimmedGoal) {
      setError(t.campaigns.goalRequired);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      submissionId.current ??= crypto.randomUUID();
      const response = await fetch("/api/agent/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submissionId.current,
          goal: trimmedGoal,
          daysCount,
          language,
          ...(defaultChannels.length > 0 ? { channels: defaultChannels } : {}),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        campaignId?: string;
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.campaignId) {
        setError(payload?.error?.message ?? t.common.somethingWentWrong);
        setLoading(false);
        return;
      }

      submissionId.current = null;
      router.push(`/campaigns/${payload.campaignId}`);
      router.refresh();
    } catch {
      setError(t.runner.network);
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4">
      <h2 className="font-display text-base font-semibold text-ink-950">
        {t.campaigns.formTitle}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="campaign-goal"
            className="block text-sm font-medium text-ink-800"
          >
            {t.campaigns.goalLabel}
          </label>
          <Textarea
            id="campaign-goal"
            name="goal"
            rows={3}
            maxLength={1500}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder={t.campaigns.goalPlaceholder}
            disabled={loading}
            required
          />
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <fieldset className="space-y-1.5" disabled={loading}>
            <legend className="text-xs font-medium text-ink-600">
              {t.campaigns.daysLabel}
            </legend>
            <div className="inline-flex rounded-md border border-ink-200 bg-ink-50 p-0.5">
              {([5, 7] as const).map((days) => {
                const active = daysCount === days;
                return (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDaysCount(days)}
                    className={clsx(
                      "rounded-sm px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "bg-accent text-accent-contrast"
                        : "text-ink-600 hover:text-ink-950",
                    )}
                  >
                    {days === 5 ? t.campaigns.days5 : t.campaigns.days7}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-1.5" disabled={loading}>
            <legend className="text-xs font-medium text-ink-600">
              {t.campaigns.languageLabel}
            </legend>
            <div className="inline-flex rounded-md border border-ink-200 bg-ink-50 p-0.5">
              {(["ru", "en"] as const).map((lang) => {
                const active = language === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(lang)}
                    className={clsx(
                      "rounded-sm px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "bg-accent text-accent-contrast"
                        : "text-ink-600 hover:text-ink-950",
                    )}
                  >
                    {lang === "ru" ? t.campaigns.langRu : t.campaigns.langEn}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-2 rounded-md border border-ink-200 bg-ink-50 p-3"
          >
            <p className="text-xs font-medium text-accent">{stepMessages[stepIndex]}</p>
            <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className={clsx(
                    "h-1.5 rounded-full transition-colors",
                    idx <= stepIndex ? "bg-accent" : "bg-ink-200",
                  )}
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div>
          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            {loading ? t.campaigns.launching : t.campaigns.launch}
          </Button>
        </div>
      </form>
    </Card>
  );
}

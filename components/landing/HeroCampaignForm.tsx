"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useMessages } from "@/components/providers/LocaleProvider";

const GOAL_MAX_LENGTH = 1500;

/**
 * Quick-start campaign box right in the homepage hero (Sprint 7): takes a
 * client/campaign goal and routes straight into the Weekly Campaign Agent
 * (`/campaigns?goal=…` when signed in, or `/register?next=/campaigns&goal=…`
 * for guests so sign-up and onboarding carry the goal through).
 */
export function HeroCampaignForm({ signedIn }: { signedIn: boolean }) {
  const t = useMessages();
  const router = useRouter();
  const [goal, setGoal] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = goal.trim().slice(0, GOAL_MAX_LENGTH);
    if (signedIn) {
      router.push(
        trimmed ? `/campaigns?goal=${encodeURIComponent(trimmed)}` : "/campaigns",
      );
      return;
    }
    const target = trimmed
      ? `/register?next=/campaigns&goal=${encodeURIComponent(trimmed)}`
      : "/register?next=/campaigns";
    router.push(target);
  }

  return (
    <form
      onSubmit={handleSubmit}
      action={signedIn ? "/campaigns" : "/register"}
      method="get"
      className="mt-6 rounded-xl bg-surface p-3 shadow-sm ring-1 ring-ink-200/80 focus-within:ring-2 focus-within:ring-accent sm:p-4"
    >
      {!signedIn && <input type="hidden" name="next" value="/campaigns" />}
      <label htmlFor="hero-campaign-goal" className="sr-only">
        {t.landing.goalLabel}
      </label>
      <textarea
        id="hero-campaign-goal"
        name="goal"
        rows={2}
        maxLength={GOAL_MAX_LENGTH}
        value={goal}
        onChange={(event) => setGoal(event.target.value)}
        placeholder={t.landing.goalPlaceholder}
        className="w-full resize-none bg-transparent text-base text-ink-950 placeholder:text-ink-600 focus:outline-none"
      />
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-ink-200/60 pt-3">
        <Button type="submit" className="w-full sm:w-auto">
          {t.landing.ctaBuild}
        </Button>
      </div>
    </form>
  );
}

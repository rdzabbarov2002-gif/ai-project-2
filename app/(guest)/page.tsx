import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/supabase/auth";
import { HeroCampaignForm } from "@/components/landing/HeroCampaignForm";
import { pageMetadata, site } from "@/config/site";
import { faqFacts } from "@/lib/faq-facts";
import { faq } from "@/content/faq";
import { getLocale, getMessages } from "@/lib/i18n/server";

/** The FAQ entries featured directly on the landing page (content/faq.ts). */
const LANDING_QUESTIONS = ["brand-brain", "agent", "approval"];

// The full title on its own — no "· AI Marketing Workspace" suffix.
export const metadata = {
  ...pageMetadata(site.title, site.description, "/"),
  title: { absolute: site.title },
};

function SectionHeader({
  title,
  href,
  link,
}: {
  title: string;
  href: string;
  link: string;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-lg font-extrabold tracking-tight text-ink-950">
        {title}
      </h2>
      <Link href={href} className="text-sm font-bold text-accent hover:underline">
        {link}
      </Link>
    </div>
  );
}

/**
 * Focused SMM Workspace homepage (Sprint 7):
 * 1. Hero centered on the 3-step workflow (Brand Brain → Weekly Campaign AI
 *    Agent → Client Approval Link) with an immediate quick-start goal box.
 * 2. Three-step value breakdown showing what ChatGPT cannot do.
 * 3. Pricing preview & focused FAQ.
 */
export default async function LandingPage() {
  const supabase = await createClient();
  const [user, facts, locale, t] = await Promise.all([
    getUser(),
    faqFacts(supabase),
    getLocale(),
    getMessages(),
  ]);
  const questions = faq(facts, locale).filter((entry) =>
    LANDING_QUESTIONS.includes(entry.id),
  );

  return (
    <main className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
      <section className="max-w-3xl">
        <p className="inline-flex max-w-full flex-wrap items-center rounded-full bg-accent-subtle px-3 py-1 text-xs font-semibold text-accent">
          {t.landing.badge}
        </p>
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-ink-950 sm:text-5xl">
          {t.landing.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-600 sm:text-lg">
          {t.landing.lead}
        </p>

        <HeroCampaignForm signedIn={Boolean(user)} />

        {user && (
          <Link
            href="/campaigns"
            className="mt-3 inline-block text-sm font-bold text-accent hover:underline"
          >
            {t.landing.toCampaigns}
          </Link>
        )}
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-ink-950 sm:text-2xl">
            {t.landing.workflowTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-600 sm:text-base">
            {t.landing.workflowLead}
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {t.landing.steps.map((step) => (
            <li
              key={step.number}
              className="flex flex-col rounded-xl bg-surface p-5 shadow-sm ring-1 ring-ink-200/60"
            >
              <span className="inline-flex w-fit rounded-md bg-accent-subtle px-2 py-0.5 font-display text-xs font-extrabold text-accent">
                {step.number}
              </span>
              <h3 className="mt-3 font-display text-base font-bold text-ink-950">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {!user && (
        <section className="mt-10 flex flex-col gap-4 rounded-xl bg-ink-950 p-5 text-ink-50 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0 space-y-1">
            <h2 className="font-display text-lg font-extrabold">
              {t.landing.ctaBannerTitle}
            </h2>
            <p className="text-sm text-ink-50/80">{t.landing.ctaBannerText}</p>
          </div>
          <Link
            href="/register?next=/campaigns"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-surface px-4 py-2.5 text-sm font-extrabold text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {t.nav.getStarted}
          </Link>
        </section>
      )}

      <section className="mt-10">
        <SectionHeader title={t.landing.plans} href="/pricing" link={t.landing.compare} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href="/pricing"
            className="rounded-xl bg-surface p-5 shadow-sm ring-1 ring-ink-200/60 transition-colors hover:ring-accent"
          >
            <h3 className="text-sm font-extrabold text-ink-600">{t.landing.free}</h3>
            <p className="mt-0.5 text-[28px] font-extrabold tracking-tight text-ink-950">
              $0
            </p>
            <p className="mt-1 text-sm font-semibold leading-snug text-ink-600">
              {t.landing.freeAllowance(facts.freeGenerations, facts.freeClients)}
            </p>
          </Link>
          <Link
            href="/pricing"
            className="rounded-xl bg-accent p-5 text-accent-contrast shadow-sm transition-colors hover:bg-accent-hover"
          >
            <h3 className="text-sm font-extrabold">Pro</h3>
            <p className="mt-0.5 text-[28px] font-extrabold tracking-tight">
              {typeof facts.proPrice === "number" ? (
                <>
                  ${Number(facts.proPrice)}
                  <span className="text-sm font-semibold">{t.landing.perMonth}</span>
                </>
              ) : (
                "Pro"
              )}
            </p>
            <p className="mt-1 text-sm font-semibold leading-snug">
              {t.landing.proLine(facts.proGenerations, facts.proClients, facts.trialDays)}
            </p>
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <SectionHeader title={t.landing.questions} href="/faq" link={t.landing.all} />
        <div className="space-y-2">
          {questions.map((entry) => (
            <details
              key={entry.id}
              className="group rounded-lg bg-surface shadow-sm ring-1 ring-ink-200/60"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-[15px] font-bold text-ink-950 [&::-webkit-details-marker]:hidden">
                {entry.question}
                <svg
                  viewBox="0 0 24 24"
                  className="h-[18px] w-[18px] shrink-0 text-ink-600 transition-transform group-open:rotate-45"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="px-4 pb-4 text-sm text-ink-600">{entry.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}

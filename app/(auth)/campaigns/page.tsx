import Link from "next/link";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { getActiveCompanyProfile } from "@/lib/company-profiles/active";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { INTL_LOCALE } from "@/lib/i18n/config";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { CampaignGeneratorForm } from "@/components/campaigns/CampaignGeneratorForm";

/** The goal field's own limit (lib/agent/schemas.ts). */
const GOAL_MAX_LENGTH = 1500;

export default async function CampaignsPage(props: {
  searchParams: Promise<{ goal?: string | string[] }>;
}) {
  const { goal: goalParam } = await props.searchParams;
  // Sprint 7: the homepage hero's quick-start box sends ?goal=… here
  // (straight, or through sign-up) — it pre-fills the agent's form.
  const initialGoal =
    typeof goalParam === "string" ? goalParam.trim().slice(0, GOAL_MAX_LENGTH) : "";
  const user = await requireUser();
  const supabase = await createClient();
  const [locale, t] = await Promise.all([getLocale(), getMessages()]);

  const activeClient = await getActiveCompanyProfile(supabase, user.id);

  let campaignsQuery = supabase
    .from("campaigns")
    .select("id, title, goal, status, days_count, created_at, campaign_items(id)")
    .eq("user_id", user.id);

  if (activeClient) {
    campaignsQuery = campaignsQuery.eq("company_profile_id", activeClient.id);
  }

  const { data: campaigns, error } = await campaignsQuery
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Failed to load campaigns: ${error.message}`);
  }

  const campaignList = campaigns ?? [];

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      <div className="space-y-1">
        <h1 className="font-display text-xl font-semibold text-ink-950">
          {t.campaigns.title}
        </h1>
        <p className="text-sm text-ink-600">{t.campaigns.lead}</p>
      </div>

      {activeClient ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-ink-600">
                {t.campaigns.activeClientLabel}:
              </span>
              <span className="truncate text-sm font-semibold text-ink-950">
                {activeClient.name}
              </span>
              {activeClient.niche && <Badge tone="neutral">{activeClient.niche}</Badge>}
            </div>
            <p className="text-xs text-ink-600">{t.campaigns.antiRepetitionHint}</p>
          </div>
          <Link
            href="/profile"
            className="shrink-0 text-xs font-medium text-accent hover:underline"
          >
            {t.campaigns.editBrandBrain}
          </Link>
        </Card>
      ) : (
        <Card className="space-y-2 border-dashed">
          <p className="text-xs text-ink-600">{t.campaigns.noClientBanner}</p>
          <Link
            href="/profile"
            className="inline-block text-xs font-medium text-accent hover:underline"
          >
            {t.campaigns.setupBrandBrain}
          </Link>
        </Card>
      )}

      <CampaignGeneratorForm
        defaultLanguage={locale}
        initialGoal={initialGoal}
        defaultChannels={activeClient?.primary_channels ?? []}
      />

      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-ink-950">
          {t.campaigns.listTitle}
        </h2>

        {campaignList.length === 0 ? (
          <div className="rounded-md border border-dashed border-ink-200 p-8 text-center text-sm text-ink-600">
            {t.campaigns.emptyList}
          </div>
        ) : (
          <div className="space-y-3">
            {campaignList.map((campaign) => {
              const itemCount = Array.isArray(campaign.campaign_items)
                ? campaign.campaign_items.length
                : 0;
              const statusLabel =
                (t.campaigns.status as Record<string, string>)[campaign.status] ??
                campaign.status;
              const isApproved = campaign.status === "approved";

              return (
                <Link
                  key={campaign.id}
                  href={`/campaigns/${campaign.id}`}
                  className="block rounded-lg border border-ink-200 bg-surface p-4 transition-colors hover:border-accent"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 flex-1 break-words font-display text-sm font-semibold text-ink-950">
                      {campaign.title}
                    </h3>
                    <Badge tone={isApproved ? "accent" : "neutral"}>{statusLabel}</Badge>
                  </div>

                  <p className="mt-1 line-clamp-2 break-words text-xs text-ink-600">
                    {campaign.goal}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-600">
                    <span>{t.campaigns.cardsCount(itemCount)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.campaigns.daysBadge(campaign.days_count)}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={campaign.created_at}>
                      {new Date(campaign.created_at).toLocaleDateString(
                        INTL_LOCALE[locale],
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          timeZone: "UTC",
                        },
                      )}
                    </time>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

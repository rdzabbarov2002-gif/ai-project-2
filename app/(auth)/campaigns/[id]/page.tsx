import Link from "next/link";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/company-profiles/active";
import { firstEmbed, type Embed } from "@/lib/supabase/embed";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { INTL_LOCALE } from "@/lib/i18n/config";
import { getSiteUrl } from "@/lib/site-url";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { CampaignSharePanel } from "@/components/campaigns/CampaignSharePanel";
import { CampaignItemCard } from "@/components/campaigns/CampaignItemCard";

export default async function CampaignDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  const user = await requireUser();
  const [locale, t, siteOrigin] = await Promise.all([
    getLocale(),
    getMessages(),
    getSiteUrl(),
  ]);

  if (!isValidUuid(params.id)) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
        <Link href="/campaigns" className="text-sm text-accent hover:underline">
          {t.campaigns.backToCampaigns}
        </Link>
        <p className="text-sm text-ink-600">{t.campaigns.unavailable}</p>
      </main>
    );
  }

  const supabase = await createClient();
  const [{ data: campaign, error: campaignError }, { data: items, error: itemsError }] =
    await Promise.all([
      supabase
        .from("campaigns")
        .select(
          "id, title, goal, status, days_count, editor_notes, share_token, share_enabled, share_expires_at, created_at, company_profiles(name)",
        )
        .eq("id", params.id)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("campaign_items")
        .select("*")
        .eq("campaign_id", params.id)
        .eq("user_id", user.id)
        .order("day_number", { ascending: true })
        .order("sort_order", { ascending: true }),
    ]);

  if (campaignError) {
    throw new Error(`Failed to load campaign: ${campaignError.message}`);
  }
  if (itemsError) {
    throw new Error(`Failed to load campaign items: ${itemsError.message}`);
  }

  if (!campaign) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
        <Link href="/campaigns" className="text-sm text-accent hover:underline">
          {t.campaigns.backToCampaigns}
        </Link>
        <p className="text-sm text-ink-600">{t.campaigns.unavailable}</p>
      </main>
    );
  }

  const clientProfile = firstEmbed(
    campaign.company_profiles as unknown as Embed<{ name: string }>,
  );
  const statusLabel =
    (t.campaigns.status as Record<string, string>)[campaign.status] ?? campaign.status;
  const isApproved = campaign.status === "approved";
  const itemRows = items ?? [];

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      <div>
        <Link
          href="/campaigns"
          className="text-xs font-medium text-accent hover:underline"
        >
          {t.campaigns.backToCampaigns}
        </Link>
      </div>

      <header className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="min-w-0 flex-1 break-words font-display text-xl font-semibold text-ink-950">
            {campaign.title}
          </h1>
          <Badge tone={isApproved ? "accent" : "neutral"}>{statusLabel}</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-600">
          {clientProfile?.name && <Badge tone="neutral">{clientProfile.name}</Badge>}
          <span>{t.campaigns.daysBadge(campaign.days_count)}</span>
          <span aria-hidden="true">·</span>
          <span>{t.campaigns.cardsCount(itemRows.length)}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={campaign.created_at}>
            {new Date(campaign.created_at).toLocaleDateString(INTL_LOCALE[locale], {
              year: "numeric",
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </div>
      </header>

      <CampaignSharePanel
        campaignId={campaign.id}
        initialShareEnabled={campaign.share_enabled}
        initialShareToken={campaign.share_token}
        initialShareExpiresAt={campaign.share_expires_at}
        siteOrigin={siteOrigin}
        locale={locale}
      />

      <Card className="space-y-1.5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-600">
          {t.campaigns.goalHeading}
        </h2>
        <p className="whitespace-pre-wrap break-words text-sm text-ink-950">
          {campaign.goal}
        </p>
      </Card>

      {campaign.editor_notes && (
        <details className="group rounded-lg border border-ink-200 bg-surface p-4">
          <summary className="cursor-pointer list-none text-xs font-semibold text-accent">
            <span className="inline-flex items-center gap-1.5">
              <span>{t.campaigns.editorNotesTitle}</span>
              <span
                aria-hidden="true"
                className="transition-transform group-open:rotate-90"
              >
                ▸
              </span>
            </span>
          </summary>
          <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-ink-800">
            {campaign.editor_notes}
          </p>
        </details>
      )}

      <section className="space-y-4">
        {itemRows.map((item) => (
          <CampaignItemCard key={item.id} initialItem={item} campaignId={campaign.id} />
        ))}
      </section>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicCampaignByToken } from "@/lib/campaigns/approval";
import { getMessages } from "@/lib/i18n/server";
import { Card } from "@/components/ui/Card";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { PublicApprovalBoard } from "@/components/campaigns/PublicApprovalBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PublicCampaignApprovalPage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  const t = await getMessages();
  const admin = createAdminClient();
  const campaign = await getPublicCampaignByToken(admin, token);

  return (
    <div className="min-h-screen bg-ink-50">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-5 sm:px-6 sm:py-8">
        <div className="flex items-center justify-end gap-1.5">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <main id="content" className="space-y-6">
          {!campaign ? (
            <Card className="space-y-2 p-6 text-center sm:p-8">
              <h1 className="font-display text-lg font-semibold text-ink-950">
                {t.campaigns.linkUnavailableTitle}
              </h1>
              <p className="text-sm text-ink-600">
                {t.campaigns.linkUnavailableDescription}
              </p>
            </Card>
          ) : (
            <PublicApprovalBoard token={token} campaign={campaign} />
          )}
        </main>

        <footer className="pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center rounded-full border border-ink-200 bg-surface px-3 py-1 text-xs font-medium text-ink-600 transition-colors hover:border-accent hover:text-accent"
          >
            {t.campaigns.poweredByBadge}
          </Link>
        </footer>
      </div>
    </div>
  );
}

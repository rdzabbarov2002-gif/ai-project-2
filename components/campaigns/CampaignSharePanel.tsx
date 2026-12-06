"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useMessages } from "@/components/providers/LocaleProvider";
import { INTL_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  enableCampaignShareLink,
  revokeCampaignShareLink,
} from "@/app/(auth)/campaigns/actions";

export function CampaignSharePanel({
  campaignId,
  initialShareEnabled,
  initialShareToken,
  initialShareExpiresAt,
  siteOrigin,
  locale,
}: {
  campaignId: string;
  initialShareEnabled: boolean;
  initialShareToken: string | null;
  initialShareExpiresAt: string | null;
  siteOrigin: string;
  locale: Locale;
}) {
  const t = useMessages();
  const router = useRouter();
  const { toast } = useToast();

  const [shareEnabled, setShareEnabled] = useState(initialShareEnabled);
  const [shareToken, setShareToken] = useState<string | null>(initialShareToken);
  const [shareExpiresAt, setShareExpiresAt] = useState<string | null>(
    initialShareExpiresAt,
  );
  const [copied, setCopied] = useState(false);

  const [isCreating, startCreateTransition] = useTransition();
  const [isRevoking, startRevokeTransition] = useTransition();

  const isExpired =
    Boolean(shareExpiresAt) &&
    Number.isFinite(Date.parse(shareExpiresAt!)) &&
    Date.parse(shareExpiresAt!) <= Date.now();

  const isActive = shareEnabled && Boolean(shareToken) && !isExpired;
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : siteOrigin;
  const shareUrl = shareToken ? `${origin}/approve/${shareToken}` : "";

  function handleCreateLink() {
    startCreateTransition(async () => {
      const result = await enableCampaignShareLink(campaignId);
      if (!result.ok) {
        toast(t.campaigns.shareActionFailed, "error");
        return;
      }
      setShareEnabled(true);
      setShareToken(result.token);
      setShareExpiresAt(result.expiresAt);
      const nextUrl = `${origin}/approve/${result.token}`;
      const didCopy = await copyToClipboard(nextUrl);
      setCopied(didCopy);
      toast(
        didCopy ? t.campaigns.shareLinkCopied : t.campaigns.shareLinkCreated,
        "success",
      );
      router.refresh();
    });
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    const ok = await copyToClipboard(shareUrl);
    setCopied(ok);
    toast(
      ok ? t.campaigns.shareLinkCopied : t.common.copyFailedToast,
      ok ? "success" : "error",
    );
  }

  function handleRevokeLink() {
    startRevokeTransition(async () => {
      const result = await revokeCampaignShareLink(campaignId);
      if (!result.ok) {
        toast(t.campaigns.shareActionFailed, "error");
        return;
      }
      setShareEnabled(false);
      setShareToken(null);
      setShareExpiresAt(null);
      setCopied(false);
      toast(t.campaigns.shareLinkRevoked, "success");
      router.refresh();
    });
  }

  const formattedExpiry = shareExpiresAt
    ? new Date(shareExpiresAt).toLocaleDateString(INTL_LOCALE[locale], {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  return (
    <Card className="space-y-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-ink-950">
            {t.campaigns.sharePanelTitle}
          </h2>
          {isActive && formattedExpiry && (
            <span className="text-xs text-ink-600">
              {t.campaigns.shareExpiresOn(formattedExpiry)}
            </span>
          )}
        </div>
        <p className="text-xs text-ink-600">{t.campaigns.sharePanelLead}</p>
      </div>

      {!isActive ? (
        <div>
          <Button
            type="button"
            variant="primary"
            disabled={isCreating}
            onClick={handleCreateLink}
            className="px-3.5 py-1.5 text-xs"
          >
            {isCreating ? t.campaigns.creatingShareLink : t.campaigns.createShareLink}
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <Input
            readOnly
            value={shareUrl}
            aria-label={t.campaigns.sharePanelTitle}
            onFocus={(e) => e.currentTarget.select()}
            className="font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={() => void handleCopyLink()}
              className="px-3.5 py-1.5 text-xs"
            >
              {copied ? t.common.copied : t.campaigns.copyShareLink}
            </Button>
            <a
              href={`/approve/${shareToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("secondary", "px-3.5 py-1.5 text-xs")}
            >
              {t.campaigns.openShareLink}
            </a>
            <Button
              type="button"
              variant="secondary"
              disabled={isRevoking}
              onClick={handleRevokeLink}
              className="px-3.5 py-1.5 text-xs"
            >
              {isRevoking ? t.campaigns.revokingShareLink : t.campaigns.revokeShareLink}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

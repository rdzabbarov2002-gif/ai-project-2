"use client";

import { useState } from "react";
import clsx from "clsx";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { useMessages } from "@/components/providers/LocaleProvider";
import type {
  PublicCampaignItem,
  PublicCampaignItemStatus,
  PublicCampaignView,
} from "@/lib/campaigns/approval";

export function PublicApprovalBoard({
  token,
  campaign,
}: {
  token: string;
  campaign: PublicCampaignView;
}) {
  const t = useMessages();
  const { toast } = useToast();

  const [items, setItems] = useState<PublicCampaignItem[]>(campaign.items);
  const [openCommentId, setOpenCommentId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const item of campaign.items) {
      if (item.client_comment) map[item.id] = item.client_comment;
    }
    return map;
  });
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});

  const totalCount = items.length;
  const approvedCount = items.filter((item) => item.status === "approved").length;
  const allApproved = totalCount > 0 && approvedCount === totalCount;
  const progressPercent =
    totalCount > 0 ? Math.round((approvedCount / totalCount) * 100) : 0;

  async function submitReview(
    itemId: string,
    action: "approve" | "request_changes",
    comment?: string,
  ) {
    if (action === "request_changes" && (!comment || !comment.trim())) {
      setItemErrors((prev) => ({
        ...prev,
        [itemId]: t.campaigns.clientCommentRequired,
      }));
      return;
    }

    setItemErrors((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setSubmittingId(itemId);
    setSavedNoticeId(null);

    try {
      const response = await fetch(`/api/approve/${encodeURIComponent(token)}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId,
          action,
          ...(action === "request_changes" && comment ? { comment: comment.trim() } : {}),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        itemStatus?: PublicCampaignItemStatus;
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.ok || !payload.itemStatus) {
        const message = payload?.error?.message ?? t.common.somethingWentWrong;
        setItemErrors((prev) => ({ ...prev, [itemId]: message }));
        toast(message, "error");
        setSubmittingId(null);
        return;
      }

      const trimmedComment = comment?.trim() ?? "";
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: payload.itemStatus!,
                client_comment: action === "request_changes" ? trimmedComment : null,
              }
            : item,
        ),
      );
      if (action === "approve") {
        setCommentDrafts((prev) => ({ ...prev, [itemId]: "" }));
      }
      setOpenCommentId(null);
      setSubmittingId(null);
      setSavedNoticeId(itemId);
      toast(t.campaigns.reviewSavedToast, "success");
    } catch {
      setItemErrors((prev) => ({ ...prev, [itemId]: t.runner.network }));
      toast(t.runner.network, "error");
      setSubmittingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <header className="space-y-3 rounded-lg border border-ink-200 bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{t.campaigns.approvalPortalBadge}</Badge>
            {campaign.client_name && (
              <span className="text-xs font-semibold text-ink-800">
                {campaign.client_name}
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-ink-800">
            {t.campaigns.approvalProgress(approvedCount, totalCount)}
          </span>
        </div>

        <h1 className="break-words font-display text-xl font-semibold text-ink-950">
          {campaign.title}
        </h1>

        <div className="space-y-1.5">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-ink-200"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={approvedCount}
            aria-label={t.campaigns.approvalProgress(approvedCount, totalCount)}
          >
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {allApproved && (
          <p
            role="status"
            className="rounded-md bg-accent-subtle px-3 py-2 text-xs font-medium text-accent"
          >
            {t.campaigns.approvalAllApprovedBanner}
          </p>
        )}
      </header>

      <section className="space-y-4">
        {items.map((item) => {
          const channelLabel =
            (t.campaigns.channels as Record<string, string>)[item.channel] ??
            item.channel;
          const statusLabel =
            (t.campaigns.status as Record<string, string>)[item.status] ?? item.status;
          const isApproved = item.status === "approved";
          const isChangesRequested = item.status === "changes_requested";
          const isCommentOpen = openCommentId === item.id;
          const isBusy = submittingId === item.id;
          const draftComment = commentDrafts[item.id] ?? item.client_comment ?? "";
          const errorMessage = itemErrors[item.id];

          return (
            <Card
              key={item.id}
              className={clsx(
                "space-y-3 transition-colors",
                isApproved && "border-accent/50",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-600">
                    {t.campaigns.dayLabel(item.day_number)}
                  </span>
                  <Badge tone="accent">{channelLabel}</Badge>
                  <span className="text-xs text-ink-600">{item.format}</span>
                </div>
                <Badge
                  tone={
                    isApproved ? "accent" : isChangesRequested ? "upgrade" : "neutral"
                  }
                >
                  {statusLabel}
                </Badge>
              </div>

              <div className="space-y-2">
                <h2 className="break-words font-display text-base font-semibold text-ink-950">
                  {item.title}
                </h2>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-950">
                  {item.body}
                </p>
              </div>

              {item.cta && (
                <div className="rounded-md bg-ink-50 px-3 py-2 text-xs text-ink-800">
                  <span className="font-semibold text-ink-950">
                    {t.campaigns.ctaLabel}:{" "}
                  </span>
                  {item.cta}
                </div>
              )}

              {item.visual_idea && (
                <div className="rounded-md border border-dashed border-ink-200 px-3 py-2 text-xs text-ink-600">
                  <span className="font-semibold text-ink-800">
                    {t.campaigns.visualIdeaLabel}:{" "}
                  </span>
                  {item.visual_idea}
                </div>
              )}

              {isChangesRequested && item.client_comment && !isCommentOpen && (
                <div className="rounded-md border border-ink-200 bg-upgrade-subtle px-3 py-2 text-xs text-upgrade-ink">
                  <span className="font-semibold">
                    {t.campaigns.clientFeedbackHeading}:{" "}
                  </span>
                  <span className="whitespace-pre-wrap break-words">
                    {item.client_comment}
                  </span>
                </div>
              )}

              {isCommentOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitReview(item.id, "request_changes", draftComment);
                  }}
                  className="space-y-2.5 rounded-md border border-ink-200 bg-ink-50 p-3"
                >
                  <label
                    htmlFor={`comment-${item.id}`}
                    className="block text-xs font-medium text-ink-800"
                  >
                    {t.campaigns.clientCommentLabel}
                  </label>
                  <Textarea
                    id={`comment-${item.id}`}
                    rows={3}
                    maxLength={1000}
                    value={draftComment}
                    onChange={(e) =>
                      setCommentDrafts((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    placeholder={t.campaigns.clientCommentPlaceholder}
                    disabled={isBusy}
                    required
                  />
                  {errorMessage && (
                    <p role="alert" className="text-xs text-danger">
                      {errorMessage}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="submit"
                      disabled={isBusy}
                      className="px-3 py-1.5 text-xs"
                    >
                      {isBusy
                        ? t.campaigns.submittingReview
                        : t.campaigns.submitChangesAction}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isBusy}
                      onClick={() => {
                        setOpenCommentId(null);
                        setItemErrors((prev) => {
                          const next = { ...prev };
                          delete next[item.id];
                          return next;
                        });
                      }}
                      className="px-3 py-1.5 text-xs"
                    >
                      {t.campaigns.cancelEdit}
                    </Button>
                  </div>
                </form>
              )}

              {!isCommentOpen && errorMessage && (
                <p role="alert" className="text-xs text-danger">
                  {errorMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={isApproved ? "secondary" : "primary"}
                    disabled={isBusy || isApproved}
                    onClick={() => void submitReview(item.id, "approve")}
                    className="px-3.5 py-1.5 text-xs"
                  >
                    {isBusy && !isCommentOpen
                      ? t.campaigns.submittingReview
                      : isApproved
                        ? `✓ ${t.campaigns.approvedState}`
                        : t.campaigns.approveAction}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isBusy}
                    onClick={() => {
                      setSavedNoticeId(null);
                      setOpenCommentId((prev) => (prev === item.id ? null : item.id));
                    }}
                    className="px-3.5 py-1.5 text-xs"
                  >
                    {t.campaigns.requestChangesAction}
                  </Button>
                </div>

                {savedNoticeId === item.id && (
                  <span role="status" className="text-xs font-medium text-accent">
                    ✓ {t.campaigns.reviewSavedToast}
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { useMessages } from "@/components/providers/LocaleProvider";
import {
  toggleCampaignItemStatusAction,
  updateCampaignItemAction,
} from "@/app/(auth)/campaigns/actions";
import type { CampaignItemRow } from "@/lib/agent/weekly-campaign";

export function CampaignItemCard({
  initialItem,
  campaignId,
}: {
  initialItem: CampaignItemRow;
  campaignId: string;
}) {
  const t = useMessages();
  const router = useRouter();
  // Reuse after an ambiguous network response. The server also binds it to the input.
  const submissionId = useRef<string | null>(null);
  const { toast } = useToast();

  const [item, setItem] = useState<CampaignItemRow>(initialItem);
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(initialItem.title);
  const [bodyDraft, setBodyDraft] = useState(initialItem.body);
  const [ctaDraft, setCtaDraft] = useState(initialItem.cta ?? "");
  const [visualDraft, setVisualDraft] = useState(initialItem.visual_idea ?? "");

  const [showRegenerate, setShowRegenerate] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [applyingFeedback, setApplyingFeedback] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isSaving, startSaveTransition] = useTransition();
  const [isToggling, startToggleTransition] = useTransition();

  useEffect(() => {
    setItem(initialItem);
  }, [initialItem]);

  const channelLabel =
    (t.campaigns.channels as Record<string, string>)[item.channel] ?? item.channel;

  const statusLabel =
    (t.campaigns.status as Record<string, string>)[item.status] ?? item.status;

  const isApproved = item.status === "approved";
  const isChangesRequested = item.status === "changes_requested";
  const hasClientFeedback =
    isChangesRequested && Boolean(item.client_comment && item.client_comment.trim());

  async function handleCopy() {
    const parts = [item.title, item.body, item.cta].filter((part): part is string =>
      Boolean(part && part.trim()),
    );
    const fullText = parts.join("\n\n");
    const ok = await writeClipboard(fullText);
    setCopied(ok);
    toast(ok ? t.common.copiedToast : t.common.copyFailedToast, ok ? "success" : "error");
  }

  function openEdit() {
    setTitleDraft(item.title);
    setBodyDraft(item.body);
    setCtaDraft(item.cta ?? "");
    setVisualDraft(item.visual_idea ?? "");
    setActionError(null);
    setShowRegenerate(false);
    setEditing(true);
  }

  function handleSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    startSaveTransition(async () => {
      const result = await updateCampaignItemAction({
        itemId: item.id,
        campaignId,
        title: titleDraft,
        body: bodyDraft,
        cta: ctaDraft,
        visualIdea: visualDraft,
      });
      if (!result.ok) {
        setActionError(t.campaigns.cardSaveFailed);
        toast(t.campaigns.cardSaveFailed, "error");
        return;
      }
      setItem(result.item);
      setEditing(false);
      toast(t.campaigns.cardSaved, "success");
    });
  }

  function handleToggleStatus() {
    const nextStatus = isApproved ? "draft" : "approved";
    setActionError(null);
    startToggleTransition(async () => {
      const result = await toggleCampaignItemStatusAction({
        itemId: item.id,
        campaignId,
        status: nextStatus,
      });
      if (!result.ok) {
        toast(t.campaigns.cardSaveFailed, "error");
        return;
      }
      setItem((prev) => ({ ...prev, status: result.status }));
      router.refresh();
    });
  }

  async function runCardRegeneration(
    customInstruction: string | undefined,
    fromClientFeedback: boolean,
  ) {
    setActionError(null);
    if (fromClientFeedback) {
      setApplyingFeedback(true);
    } else {
      setRegenerating(true);
    }

    try {
      submissionId.current ??= crypto.randomUUID();
      const response = await fetch("/api/agent/campaign/regenerate-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submissionId.current,
          itemId: item.id,
          ...(customInstruction && customInstruction.trim()
            ? { instruction: customInstruction.trim() }
            : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        item?: CampaignItemRow;
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.item) {
        const message = payload?.error?.message ?? t.common.somethingWentWrong;
        setActionError(message);
        toast(message, "error");
        setRegenerating(false);
        setApplyingFeedback(false);
        return;
      }

      submissionId.current = null;
      setItem(payload.item);
      setTitleDraft(payload.item.title);
      setBodyDraft(payload.item.body);
      setCtaDraft(payload.item.cta ?? "");
      setVisualDraft(payload.item.visual_idea ?? "");
      setInstruction("");
      setShowRegenerate(false);
      setRegenerating(false);
      setApplyingFeedback(false);
      toast(
        fromClientFeedback
          ? t.campaigns.clientFeedbackApplied
          : t.campaigns.cardRegenerated,
        "success",
      );
      router.refresh();
    } catch {
      setActionError(t.runner.network);
      toast(t.runner.network, "error");
      setRegenerating(false);
      setApplyingFeedback(false);
    }
  }

  async function handleRegenerate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCardRegeneration(instruction, false);
  }

  async function handleApplyClientFeedback() {
    if (!item.client_comment?.trim()) return;
    await runCardRegeneration(item.client_comment, true);
  }

  const isWorking = regenerating || applyingFeedback;

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-600">
            {t.campaigns.dayLabel(item.day_number)}
          </span>
          <Badge tone="accent">{channelLabel}</Badge>
          <span className="text-xs text-ink-600">{item.format}</span>
        </div>
        <Badge tone={isApproved ? "accent" : isChangesRequested ? "upgrade" : "neutral"}>
          {statusLabel}
        </Badge>
      </div>

      {hasClientFeedback && !editing && (
        <div className="space-y-2.5 rounded-md border border-ink-200 bg-upgrade-subtle p-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-upgrade-ink">
              {t.campaigns.clientFeedbackHeading}
            </p>
            <p className="whitespace-pre-wrap break-words text-xs text-upgrade-ink">
              {item.client_comment}
            </p>
          </div>
          <div>
            <Button
              type="button"
              variant="primary"
              disabled={isWorking}
              onClick={() => void handleApplyClientFeedback()}
              className="px-3 py-1.5 text-xs"
            >
              {applyingFeedback
                ? t.campaigns.applyingClientFeedbackAi
                : t.campaigns.applyClientFeedbackAi}
            </Button>
          </div>
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div className="space-y-1">
            <label
              htmlFor={`title-${item.id}`}
              className="block text-xs font-medium text-ink-600"
            >
              {t.campaigns.fieldTitle}
            </label>
            <Input
              id={`title-${item.id}`}
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              maxLength={200}
              required
              disabled={isSaving}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`body-${item.id}`}
              className="block text-xs font-medium text-ink-600"
            >
              {t.campaigns.fieldBody}
            </label>
            <Textarea
              id={`body-${item.id}`}
              rows={6}
              value={bodyDraft}
              onChange={(e) => setBodyDraft(e.target.value)}
              maxLength={6000}
              required
              disabled={isSaving}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`cta-${item.id}`}
              className="block text-xs font-medium text-ink-600"
            >
              {t.campaigns.fieldCta}
            </label>
            <Input
              id={`cta-${item.id}`}
              value={ctaDraft}
              onChange={(e) => setCtaDraft(e.target.value)}
              maxLength={500}
              disabled={isSaving}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`visual-${item.id}`}
              className="block text-xs font-medium text-ink-600"
            >
              {t.campaigns.fieldVisual}
            </label>
            <Textarea
              id={`visual-${item.id}`}
              rows={2}
              value={visualDraft}
              onChange={(e) => setVisualDraft(e.target.value)}
              maxLength={1000}
              disabled={isSaving}
            />
          </div>

          {actionError && (
            <p role="alert" className="text-xs text-danger">
              {actionError}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? t.campaigns.savingCard : t.campaigns.saveCard}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => setEditing(false)}
            >
              {t.campaigns.cancelEdit}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-ink-950">
              {item.title}
            </h3>
            <p className="whitespace-pre-wrap break-words text-sm text-ink-950">
              {item.body}
            </p>
          </div>

          {item.cta && (
            <div className="rounded-md bg-ink-50 px-3 py-2 text-xs text-ink-800">
              <span className="font-semibold text-ink-950">{t.campaigns.ctaLabel}: </span>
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

          {showRegenerate && (
            <form
              onSubmit={handleRegenerate}
              className="space-y-2 rounded-md border border-ink-200 bg-ink-50 p-3"
            >
              <label
                htmlFor={`regen-${item.id}`}
                className="block text-xs font-medium text-ink-800"
              >
                {t.campaigns.regenerateInstructionLabel}
              </label>
              <Input
                id={`regen-${item.id}`}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                maxLength={500}
                placeholder={t.campaigns.regenerateInstructionPlaceholder}
                disabled={isWorking}
              />
              {actionError && (
                <p role="alert" className="text-xs text-danger">
                  {actionError}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isWorking}>
                  {regenerating
                    ? t.campaigns.regeneratingCard
                    : t.campaigns.runRegenerate}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isWorking}
                  onClick={() => {
                    setShowRegenerate(false);
                    setActionError(null);
                  }}
                >
                  {t.campaigns.cancelEdit}
                </Button>
              </div>
            </form>
          )}

          {!showRegenerate && actionError && (
            <p role="alert" className="text-xs text-danger">
              {actionError}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCopy}
              className="px-3 py-1.5 text-xs"
            >
              {copied ? t.common.copied : t.campaigns.copyCard}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={openEdit}
              className="px-3 py-1.5 text-xs"
            >
              {t.campaigns.editCard}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isWorking}
              onClick={() => {
                setActionError(null);
                setShowRegenerate((prev) => !prev);
              }}
              className="px-3 py-1.5 text-xs"
            >
              {regenerating ? t.campaigns.regeneratingCard : t.campaigns.regenerateCard}
            </Button>
            <Button
              type="button"
              variant={isApproved ? "secondary" : "primary"}
              disabled={isToggling || isWorking}
              onClick={handleToggleStatus}
              className="px-3 py-1.5 text-xs"
            >
              {isApproved ? t.campaigns.unapproveCard : t.campaigns.approveCard}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

async function writeClipboard(text: string): Promise<boolean> {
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

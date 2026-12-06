"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import { setActiveCompanyProfile } from "@/app/(auth)/profile/actions";
import { useMessages } from "@/components/providers/LocaleProvider";

export interface ClientProfileSummary {
  id: string;
  name: string;
  niche: string | null;
}

export function ClientProfileSelector({
  clients,
  activeClientId,
  maxClients,
  isCreatingNew,
}: {
  clients: ClientProfileSummary[];
  activeClientId: string | null;
  maxClients: number | null;
  isCreatingNew: boolean;
}) {
  const t = useMessages();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canCreateMore = maxClients === null || clients.length < maxClients;
  const countLabel =
    maxClients === null
      ? t.profile.clientCountUnlimited(clients.length)
      : t.profile.clientCount(clients.length, maxClients);

  function handleSelect(profileId: string) {
    setError(null);
    startTransition(async () => {
      const result = await setActiveCompanyProfile(profileId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.replace("/profile");
      router.refresh();
    });
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-ink-950">{t.profile.clientsTitle}</h2>
          <span className="rounded-sm bg-ink-50 px-2 py-0.5 text-xs font-medium text-ink-600">
            {countLabel}
          </span>
        </div>
        {canCreateMore ? (
          !isCreatingNew && (
            <Link
              href="/profile?new=1"
              className={buttonClasses("secondary", "px-3 py-1.5 text-xs")}
            >
              {t.profile.addClient}
            </Link>
          )
        ) : (
          <Link href="/settings/billing" className="text-xs text-accent hover:underline">
            {t.profile.upgradeForMoreClients}
          </Link>
        )}
      </div>

      {clients.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {clients.map((client) => {
            const active = !isCreatingNew && client.id === activeClientId;
            return (
              <button
                key={client.id}
                type="button"
                disabled={pending}
                aria-current={active ? "true" : undefined}
                onClick={() => handleSelect(client.id)}
                className={
                  active
                    ? "max-w-full truncate rounded-md border border-accent bg-accent-subtle px-3 py-1.5 text-xs font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
                    : "max-w-full truncate rounded-md border border-ink-200 bg-surface px-3 py-1.5 text-xs font-medium text-ink-800 hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
                }
              >
                {client.name}
              </button>
            );
          })}
          {isCreatingNew && (
            <span className="rounded-md border border-dashed border-accent bg-accent-subtle px-3 py-1.5 text-xs font-semibold text-accent">
              {t.profile.newClientBadge}
            </span>
          )}
        </div>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}
    </Card>
  );
}

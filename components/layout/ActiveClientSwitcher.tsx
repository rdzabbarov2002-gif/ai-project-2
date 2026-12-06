"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setActiveCompanyProfile } from "@/app/(auth)/profile/actions";
import { useMessages } from "@/components/providers/LocaleProvider";

export interface ClientSwitcherItem {
  id: string;
  name: string;
}

const ADD_NEW_VALUE = "__new_client__";

/**
 * Compact 1–2 tap Active Client Switcher shown in the desktop sidebar and
 * the mobile header for signed-in users. Uses a native `<select>` for
 * one-tap OS pickers on phones, full keyboard accessibility, and zero
 * horizontal overflow at 360px viewport width.
 */
export function ActiveClientSwitcher({
  clients,
  activeClientId,
  compact = false,
}: {
  clients: ClientSwitcherItem[];
  activeClientId: string | null;
  compact?: boolean;
}) {
  const t = useMessages();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (clients.length === 0) {
    return (
      <Link
        href="/profile"
        className="flex w-full min-w-0 items-center justify-between gap-2 rounded-md border border-dashed border-ink-200 bg-ink-50 px-3 py-1.5 text-xs font-medium text-ink-600 hover:border-accent hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="truncate">+ {t.profile.noClientYet}</span>
      </Link>
    );
  }

  const selectedId = activeClientId ?? clients[0]!.id;

  function handleChange(nextValue: string) {
    if (nextValue === ADD_NEW_VALUE) {
      router.push("/profile?new=1");
      return;
    }
    if (nextValue === selectedId) return;
    startTransition(async () => {
      await setActiveCompanyProfile(nextValue);
      router.refresh();
    });
  }

  return (
    <div className="min-w-0 space-y-1">
      {!compact && (
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="truncate text-[11px] font-medium uppercase tracking-wide text-ink-600">
            {t.profile.activeClientLabel}
          </span>
          <Link
            href="/profile"
            aria-label={t.profile.manageClients}
            className="shrink-0 text-[11px] font-medium text-accent hover:underline"
          >
            {clients.length}
          </Link>
        </div>
      )}
      <div className="flex min-w-0 items-center gap-1.5">
        <select
          aria-label={t.profile.switchClient}
          value={selectedId}
          disabled={pending}
          onChange={(event) => handleChange(event.target.value)}
          className="h-8 w-full min-w-0 flex-1 truncate rounded-md border border-ink-200 bg-ink-50 px-2.5 text-xs font-medium text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
        >
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
          <option value={ADD_NEW_VALUE}>{t.profile.newClientOption}</option>
        </select>
        {compact && (
          <Link
            href="/profile"
            aria-label={t.profile.manageClients}
            title={t.profile.manageClients}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-ink-200 bg-ink-50 text-ink-600 hover:bg-ink-200 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>
        )}
      </div>
    </div>
  );
}

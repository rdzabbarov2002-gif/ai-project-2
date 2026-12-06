import type { ReactNode } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { GuestHeader } from "./GuestHeader";
import { AppSidebar } from "./AppSidebar";
import { MobileTabBar } from "./MobileTabBar";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { LegalLinks } from "./LegalLinks";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ActiveClientSwitcher, type ClientSwitcherItem } from "./ActiveClientSwitcher";
import { createClient } from "@/lib/supabase/server";
import {
  listUserCompanyProfiles,
  readActiveClientCookie,
  resolveActiveProfileFromList,
} from "@/lib/company-profiles/active";
import { getMessages } from "@/lib/i18n/server";

/**
 * The one responsive navigation frame (architecture doc §7): guests get a
 * plain web header and footer (Sprint 7 — no app-style bottom tab bar on
 * the public site); signed-in users get a sidebar on tablet/desktop and a
 * top bar + bottom tab bar on phones, including the Active Client Switcher
 * across every page.
 */
export async function AppShell({
  user,
  children,
}: {
  user: { id?: string; email?: string } | null;
  children: ReactNode;
}) {
  const t = await getMessages();
  const skipLink = (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:shadow-lg"
    >
      {t.common.skipToContent}
    </a>
  );

  if (!user) {
    return (
      <>
        {skipLink}
        <GuestHeader />
        <div id="content">{children}</div>
        <footer className="px-4 py-8">
          <LegalLinks />
        </footer>
      </>
    );
  }

  let clients: ClientSwitcherItem[] = [];
  let activeClientId: string | null = null;
  if (user.id) {
    try {
      const supabase = await createClient();
      const [profiles, cookieId] = await Promise.all([
        listUserCompanyProfiles(supabase, user.id),
        readActiveClientCookie(),
      ]);
      clients = profiles.map((profile) => ({ id: profile.id, name: profile.name }));
      activeClientId = resolveActiveProfileFromList(clients, cookieId)?.id ?? null;
    } catch {
      clients = [];
      activeClientId = null;
    }
  }

  return (
    <div className="md:flex">
      {skipLink}
      <AppSidebar
        email={user.email ?? ""}
        clients={clients}
        activeClientId={activeClientId}
      />
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <header className="space-y-2 border-b border-ink-200 bg-surface px-4 py-2.5 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <Logo href="/campaigns" compact />
            <div className="flex items-center gap-1.5">
              <LanguageSwitcher />
              <ThemeToggle />
              {/* Desktop has sign-out in the sidebar; phones get it here. */}
              <SignOutButton />
            </div>
          </div>
          <ActiveClientSwitcher
            clients={clients}
            activeClientId={activeClientId}
            compact
          />
        </header>
        <div id="content">{children}</div>
        <footer className="px-4 py-8">
          <LegalLinks />
        </footer>
      </div>
      <MobileTabBar />
    </div>
  );
}

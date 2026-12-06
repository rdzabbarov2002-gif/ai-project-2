import type { ReactNode } from "react";
import { NavLink } from "./NavLink";
import { APP_NAV } from "./AppSidebar";
import { getMessages } from "@/lib/i18n/server";

type NavHref = (typeof APP_NAV)[number]["href"];

const ICONS: Record<NavHref, ReactNode> = {
  "/campaigns": (
    <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm4 10h2m4 0h2m-8 4h2" />
  ),
  "/profile": (
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  ),
  "/settings/billing": (
    <path d="M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20M6 15h4" />
  ),
};

/**
 * Signed-in navigation on phones (architecture doc §7): the same three
 * sections as the desktop sidebar (APP_NAV — Campaigns, Clients, Billing),
 * fixed to the bottom and respecting the iOS home-indicator inset;
 * AppShell pads the content so nothing hides behind it.
 *
 * Sprint 7: guests no longer get a bottom tab bar — the public site is a
 * plain web page with a top header (GuestHeader).
 */
export async function MobileTabBar() {
  const t = await getMessages();
  return (
    <nav
      aria-label={t.nav.main}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-3">
        {APP_NAV.map((tab) => (
          <li key={tab.href}>
            <NavLink
              href={tab.href}
              className="flex flex-col items-center gap-1 px-0.5 pb-2 pt-2.5 text-center text-[11px] font-semibold leading-tight"
              activeClassName="text-accent"
              inactiveClassName="text-ink-600"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-[22px] w-[22px]"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {ICONS[tab.href]}
              </svg>
              {t.nav[tab.label]}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

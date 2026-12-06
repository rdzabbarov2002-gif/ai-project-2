import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { getMessages } from "@/lib/i18n/server";

/**
 * Minimal public header (Sprint 7): logo, Pricing, Sign in and the
 * "Get started" CTA, plus the theme and language switches. One row from
 * 360px up — the public site is a plain web page, so there is no bottom
 * tab bar for guests any more; Pricing folds away on the narrowest phones
 * (it is also linked from the homepage and the footer).
 */
export async function GuestHeader() {
  const t = await getMessages();
  return (
    <header className="border-b border-ink-200 bg-surface">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-4">
          <Logo />
          <nav aria-label={t.nav.main} className="hidden items-center gap-1 sm:flex">
            <NavLink
              href="/pricing"
              className="rounded-md px-2 py-1 text-sm"
              activeClassName="font-semibold text-ink-950"
              inactiveClassName="text-ink-600 hover:text-ink-950"
            >
              {t.nav.pricing}
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5">
          <ThemeToggle />
          <LanguageSwitcher />
          <Link
            href="/login"
            className="whitespace-nowrap px-1.5 py-1 text-sm text-ink-600 hover:text-ink-950 sm:px-2"
          >
            {t.nav.signIn}
          </Link>
          <Link
            href="/register?next=/campaigns"
            className={buttonClasses(
              "primary",
              "whitespace-nowrap rounded-full px-3 py-1.5 sm:px-4",
            )}
          >
            {t.nav.getStarted}
          </Link>
        </div>
      </div>
    </header>
  );
}

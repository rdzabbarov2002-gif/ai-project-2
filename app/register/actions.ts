"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/site-url";
import { headers } from "next/headers";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { track } from "@/lib/analytics";
import { clientIp, visitorIdFrom } from "@/lib/visitor";
import { getMessages } from "@/lib/i18n/server";
import { authErrorMessage } from "@/lib/i18n/auth";
import { emailSubject, ipSubject, isOverRateLimit } from "@/lib/limits/rateLimit";

const REGISTER_IP_LIMIT = { max: 30, windowSeconds: 15 * 60 };
const REGISTER_EMAIL_LIMIT = { max: 5, windowSeconds: 60 * 60 };

export interface AuthFormState {
  error: string | null;
  /** Sent back with an error so the form keeps it (see app/login/actions.ts). */
  email?: string;
}

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  // Where the new account lands once onboarding is done (Sprint 7: the
  // campaigns workspace by default, or wherever the homepage CTA pointed).
  const next = safeRedirectPath(formData.get("next"), "/campaigns");
  const onboardingPath =
    next === "/campaigns"
      ? "/onboarding"
      : `/onboarding?next=${encodeURIComponent(next)}`;
  const t = await getMessages();

  if (!email || !password) {
    return { error: t.auth.enterEmailAndPassword, email };
  }
  if (password.length < 8) {
    return { error: t.auth.passwordTooShort, email };
  }

  const headerList = await headers();
  const admin = createAdminClient();
  if (
    (await isOverRateLimit(
      admin,
      ipSubject("auth:register", clientIp(headerList)),
      REGISTER_IP_LIMIT,
    )) ||
    (await isOverRateLimit(
      admin,
      emailSubject("auth:register", email),
      REGISTER_EMAIL_LIMIT,
    ))
  ) {
    return { error: t.auth.tooManyAttempts, email };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo:
        onboardingPath === "/onboarding"
          ? `${await getSiteUrl()}/auth/callback`
          : `${await getSiteUrl()}/auth/callback?next=${encodeURIComponent(onboardingPath)}`,
    },
  });

  if (error) {
    return { error: authErrorMessage(error.message, t), email };
  }

  if (data.user) {
    await track("signed_up", data.user.id);
    // Today's visits from this browser (lib/visitor.ts) become this
    // account's: the funnel's visit → sign-up step.
    const visitor = await visitorIdFrom(headerList);
    if (visitor) await track("$create_alias", data.user.id, { alias: visitor });
  }

  // With email confirmations ON (Supabase's default), signUp succeeds but
  // returns no session yet — the user must click the emailed link first,
  // which lands on /auth/callback. With confirmations OFF, a session comes
  // back immediately and we can send them straight in. Branching on
  // `data.session` (rather than assuming one behavior) means this doesn't
  // silently break if that project setting changes later.
  // With a session straight away, new accounts start at onboarding
  // (Stage 12) — which forwards to `next` (/campaigns by default) if the
  // guest→user merge already created a profile from their guest draft.
  if (data.session) {
    redirect(onboardingPath);
  }
  redirect("/register/check-email");
}

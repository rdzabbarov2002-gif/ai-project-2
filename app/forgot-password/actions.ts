"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/site-url";
import { getMessages } from "@/lib/i18n/server";
import { authErrorMessage } from "@/lib/i18n/auth";
import { emailSubject, ipSubject, isOverRateLimit } from "@/lib/limits/rateLimit";
import { clientIp } from "@/lib/visitor";

const RESET_IP_LIMIT = { max: 10, windowSeconds: 60 * 60 };
const RESET_EMAIL_LIMIT = { max: 5, windowSeconds: 60 * 60 };

export interface ResetRequestState {
  error: string | null;
  sent: boolean;
  /** Sent back with an error so the form keeps it (see app/login/actions.ts). */
  email?: string;
}

/**
 * Emails a password-reset link. The link lands on /auth/callback, which
 * signs the person in and forwards them to /reset-password. Supabase
 * answers the same way whether or not an account exists for the address,
 * so this page can't be used to find out who has an account.
 */
export async function requestPasswordReset(
  _prevState: ResetRequestState,
  formData: FormData,
): Promise<ResetRequestState> {
  const email = String(formData.get("email") ?? "").trim();
  const t = await getMessages();

  if (!email) {
    return { error: t.auth.enterEmail, sent: false };
  }

  const headerList = await headers();
  const admin = createAdminClient();
  if (
    (await isOverRateLimit(
      admin,
      ipSubject("auth:reset", clientIp(headerList)),
      RESET_IP_LIMIT,
    )) ||
    (await isOverRateLimit(admin, emailSubject("auth:reset", email), RESET_EMAIL_LIMIT))
  ) {
    return { error: t.auth.tooManyAttempts, sent: false, email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await getSiteUrl()}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { error: authErrorMessage(error.message, t), sent: false, email };
  }

  return { error: null, sent: true };
}

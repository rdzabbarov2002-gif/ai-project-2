"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { getMessages } from "@/lib/i18n/server";
import { authErrorMessage } from "@/lib/i18n/auth";
import { emailSubject, ipSubject, isOverRateLimit } from "@/lib/limits/rateLimit";
import { clientIp } from "@/lib/visitor";

const LOGIN_IP_LIMIT = { max: 20, windowSeconds: 15 * 60 };
const LOGIN_EMAIL_LIMIT = { max: 10, windowSeconds: 15 * 60 };

export interface AuthFormState {
  error: string | null;
  /** Sent back with an error so the form keeps it: React resets a form's
   *  fields after its action runs, to their defaultValue. */
  email?: string;
}

export async function signIn(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  // `next` comes from the query string via a hidden field — validated so
  // it can only ever point back into this app (see lib/safe-redirect.ts).
  const next = safeRedirectPath(formData.get("next"), "/dashboard");
  const t = await getMessages();

  if (!email || !password) {
    return { error: t.auth.enterEmailAndPassword, email };
  }

  const headerList = await headers();
  const admin = createAdminClient();
  if (
    (await isOverRateLimit(
      admin,
      ipSubject("auth:login", clientIp(headerList)),
      LOGIN_IP_LIMIT,
    )) ||
    (await isOverRateLimit(admin, emailSubject("auth:login", email), LOGIN_EMAIL_LIMIT))
  ) {
    return { error: t.auth.tooManyAttempts, email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: authErrorMessage(error.message, t), email };
  }

  // Guest → user merge is triggered client-side (components/auth/AuthSyncListener.tsx)
  // via Supabase's onAuthStateChange, not here — a server action has no
  // access to the guest token sitting in the browser's localStorage.
  redirect(next);
}

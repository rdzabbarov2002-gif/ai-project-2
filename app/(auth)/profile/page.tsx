import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { resolvePlanLimits } from "@/lib/generation/plan";
import {
  listUserCompanyProfiles,
  readActiveClientCookie,
  resolveActiveProfileFromList,
} from "@/lib/company-profiles/active";
import { ClientProfileSelector } from "@/components/profile/ClientProfileSelector";
import { CompanyProfileForm } from "@/components/profile/CompanyProfileForm";
import { getMessages } from "@/lib/i18n/server";

/** The form's "Autofill from website" server action fetches a website and
 *  calls the AI gateway — longer than Vercel's default function limit. */
export const maxDuration = 60;

/**
 * Multi-client Brand Brain screen (Stage 12 + Sprint 4).
 *
 * No loading.tsx here, on purpose: with a loading boundary around the
 * page, Next.js 15 sometimes never renders the page a Server Action sends
 * back after revalidatePath (vercel/next.js#87529).
 */
export default async function CompanyProfilePage(props: {
  searchParams?: Promise<{ new?: string }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  const user = await requireUser();
  const supabase = await createClient();

  const [t, profiles, planLimits, activeCookieId] = await Promise.all([
    getMessages(),
    listUserCompanyProfiles(supabase, user.id),
    resolvePlanLimits(supabase, { type: "user", userId: user.id }),
    readActiveClientCookie(),
  ]);

  const canCreateMore =
    planLimits.maxCompanyProfiles === null ||
    profiles.length < planLimits.maxCompanyProfiles;
  const isCreatingNew =
    profiles.length === 0 || (searchParams.new === "1" && canCreateMore);
  const activeProfile = resolveActiveProfileFromList(profiles, activeCookieId);
  const editingProfile = isCreatingNew ? null : activeProfile;

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="font-display text-xl font-semibold text-ink-950">
        {t.profile.title}
      </h1>

      <ClientProfileSelector
        clients={profiles.map((profile) => ({
          id: profile.id,
          name: profile.name,
          niche: profile.niche,
        }))}
        activeClientId={activeProfile?.id ?? null}
        maxClients={planLimits.maxCompanyProfiles}
        isCreatingNew={isCreatingNew}
      />

      <CompanyProfileForm
        key={editingProfile?.id ?? "new"}
        hasExistingClients={profiles.length > 0}
        initialProfile={
          editingProfile
            ? {
                id: editingProfile.id,
                name: editingProfile.name,
                niche: editingProfile.niche ?? "",
                toneOfVoice: editingProfile.tone_of_voice ?? "",
                targetAudience: editingProfile.target_audience ?? "",
                usp: editingProfile.usp ?? "",
                websiteUrl: editingProfile.website_url ?? "",
                forbiddenWords: editingProfile.forbidden_words ?? "",
                examplePosts: editingProfile.example_posts ?? "",
                primaryChannels: editingProfile.primary_channels,
              }
            : null
        }
      />
    </main>
  );
}

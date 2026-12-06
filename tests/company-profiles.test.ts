import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fakeSupabase,
  type FakeResult,
  type RecordedQuery,
} from "./helpers/fakeSupabase";

const PROFILE_A = "11111111-1111-4111-8111-111111111111";
const PROFILE_B = "22222222-2222-4222-8222-222222222222";
const OTHER_USER_PROFILE = "99999999-9999-4999-8999-999999999999";

const state = vi.hoisted(() => ({
  user: { id: "user-1", email: "smm@example.com" },
  cookieMap: new Map<string, string>(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
  revalidatePath: vi.fn(),
  userClient: null as unknown,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = state.cookieMap.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      state.cookieMap.set(name, value);
      state.setCookie(name, value, options);
    },
    delete: (name: string) => {
      state.cookieMap.delete(name);
      state.deleteCookie(name);
    },
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: state.revalidatePath,
}));

vi.mock("@/lib/supabase/auth", () => ({
  requireUser: async () => state.user,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => state.userClient,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ rpc: vi.fn() }),
}));

vi.mock("@/lib/i18n/server", async () => {
  const { en } = await import("@/lib/i18n/messages/en");
  return { getMessages: async () => en };
});

const { ACTIVE_CLIENT_COOKIE, getActiveCompanyProfile, resolveActiveProfileFromList } =
  await import("@/lib/company-profiles/active");

const { createCompanyProfile, deleteCompanyProfile, setActiveCompanyProfile } =
  await import("@/app/(auth)/profile/actions");

function makeFormData(fields: Record<string, string | string[]>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      for (const item of value) form.append(key, item);
    } else {
      form.set(key, value);
    }
  }
  return form;
}

function setupUserDb(handlers: Record<string, (query: RecordedQuery) => FakeResult>) {
  const db = fakeSupabase(handlers);
  state.userClient = db.client;
  return db.queries;
}

describe("active client resolution", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.cookieMap.clear();
  });

  it("returns the cookie-selected profile when owned by the user", async () => {
    state.cookieMap.set(ACTIVE_CLIENT_COOKIE, PROFILE_B);
    const { client, queries } = fakeSupabase({
      company_profiles: (q) => {
        const eqId = q.calls.find((c) => c[0] === "eq" && c[1] === "id")?.[2];
        if (eqId === PROFILE_B) {
          return {
            data: {
              id: PROFILE_B,
              name: "Salon Luna",
              forbidden_words: "cheap",
              example_posts: "Fresh cut.",
              primary_channels: ["instagram", "whatsapp"],
            },
          };
        }
        return { data: null };
      },
    });

    const active = await getActiveCompanyProfile(client, "user-1");
    expect(active).toMatchObject({
      id: PROFILE_B,
      name: "Salon Luna",
      forbidden_words: "cheap",
      example_posts: "Fresh cut.",
      primary_channels: ["instagram", "whatsapp"],
    });
    expect(queries).toHaveLength(1);
  });

  it("falls back to the most recently updated profile when cookie is stale, unowned, or malformed", async () => {
    state.cookieMap.set(ACTIVE_CLIENT_COOKIE, OTHER_USER_PROFILE);
    const { client, queries } = fakeSupabase({
      company_profiles: (q) => {
        const eqId = q.calls.find((c) => c[0] === "eq" && c[1] === "id");
        if (eqId) return { data: null };
        return {
          data: {
            id: PROFILE_A,
            name: "Cafe Aroma",
            primary_channels: ["telegram"],
          },
        };
      },
    });

    const active = await getActiveCompanyProfile(client, "user-1");
    expect(active).toMatchObject({ id: PROFILE_A, name: "Cafe Aroma" });
    expect(queries).toHaveLength(2);
    expect(queries[1]!.calls).toContainEqual([
      "order",
      "updated_at",
      { ascending: false },
    ]);

    // Malformed non-UUID cookie skips the id lookup and goes straight to fallback
    state.cookieMap.set(ACTIVE_CLIENT_COOKIE, "not-a-uuid");
    const afterMalformed = await getActiveCompanyProfile(client, "user-1");
    expect(afterMalformed?.id).toBe(PROFILE_A);
    expect(queries).toHaveLength(3);
  });

  it("resolves from an in-memory profile list and returns null when empty", () => {
    expect(resolveActiveProfileFromList([], PROFILE_A)).toBeNull();
    const list = [
      { id: PROFILE_A, name: "Newest" },
      { id: PROFILE_B, name: "Older" },
    ];
    expect(resolveActiveProfileFromList(list, PROFILE_B)).toEqual({
      id: PROFILE_B,
      name: "Older",
    });
    expect(resolveActiveProfileFromList(list, OTHER_USER_PROFILE)).toEqual({
      id: PROFILE_A,
      name: "Newest",
    });
  });
});

describe("multi-client Server Actions & max_company_profiles enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.cookieMap.clear();
  });

  it("blocks createCompanyProfile when the user has reached plan_limits.max_company_profiles", async () => {
    const queries = setupUserDb({
      subscriptions: () => ({ data: [{ plans: { slug: "free" } }] }),
      plans: () => ({
        data: {
          slug: "free",
          plan_limits: {
            max_generations_per_month: 20,
            max_saved_results: 20,
            max_company_profiles: 1,
            allowed_tool_ids: ["ad-generator"],
            allowed_ai_models: ["openai"],
            premium_templates: false,
          },
        },
      }),
      company_profiles: () => ({ count: 1 }),
    });

    const result = await createCompanyProfile(
      { error: null, success: false },
      makeFormData({ name: "Second Client Cafe" }),
    );

    expect(result.success).toBe(false);
    expect(result.error).toContain("up to 1 client profile");
    expect(
      queries.some((q) => q.table === "company_profiles" && q.calls[0]?.[0] === "insert"),
    ).toBe(false);
    expect(state.setCookie).not.toHaveBeenCalled();
  });

  it("creates a client with Brand Brain fields when under the plan limit (or unlimited) and sets the httpOnly cookie", async () => {
    const queries = setupUserDb({
      subscriptions: () => ({ data: [{ plans: { slug: "pro" } }] }),
      plans: () => ({
        data: {
          slug: "pro",
          plan_limits: {
            max_generations_per_month: 500,
            max_saved_results: null,
            max_company_profiles: 3,
            allowed_tool_ids: "all",
            allowed_ai_models: ["openai", "claude"],
            premium_templates: true,
          },
        },
      }),
      company_profiles: (q) => {
        if (q.calls[0]?.[0] === "insert") return { data: { id: PROFILE_B } };
        return { count: 1 };
      },
    });

    const result = await createCompanyProfile(
      { error: null, success: false },
      makeFormData({
        name: "Bloom Studio",
        niche: "Florist",
        forbiddenWords: "synergy, cheap",
        examplePosts: "Hand-tied peonies ready before noon.",
        primaryChannels: ["instagram", "reels_tiktok", "instagram", "invalid_channel"],
      }),
    );

    expect(result).toEqual({ error: null, success: true, profileId: PROFILE_B });
    const insertQuery = queries.find(
      (q) => q.table === "company_profiles" && q.calls[0]?.[0] === "insert",
    )!;
    expect(insertQuery.calls[0]).toEqual([
      "insert",
      expect.objectContaining({
        user_id: "user-1",
        name: "Bloom Studio",
        forbidden_words: "synergy, cheap",
        example_posts: "Hand-tied peonies ready before noon.",
        primary_channels: ["instagram", "reels_tiktok"],
      }),
    ]);
    expect(state.setCookie).toHaveBeenCalledWith(
      ACTIVE_CLIENT_COOKIE,
      PROFILE_B,
      expect.objectContaining({ httpOnly: true, sameSite: "lax", path: "/" }),
    );
  });

  it("verifies ownership in setActiveCompanyProfile before setting the cookie", async () => {
    setupUserDb({
      company_profiles: () => ({ data: null }),
    });

    const denied = await setActiveCompanyProfile(OTHER_USER_PROFILE);
    expect(denied.error).toBeTruthy();
    expect(state.setCookie).not.toHaveBeenCalled();

    setupUserDb({
      company_profiles: () => ({ data: { id: PROFILE_A } }),
    });
    const allowed = await setActiveCompanyProfile(PROFILE_A);
    expect(allowed).toEqual({ error: null, activeId: PROFILE_A });
    expect(state.cookieMap.get(ACTIVE_CLIENT_COOKIE)).toBe(PROFILE_A);
  });

  it("reassigns or clears active_client_id cookie when deleting the active client", async () => {
    state.cookieMap.set(ACTIVE_CLIENT_COOKIE, PROFILE_A);
    setupUserDb({
      company_profiles: (q) => {
        if (q.calls[0]?.[0] === "delete") return {};
        return { data: { id: PROFILE_B } };
      },
    });

    const reassigned = await deleteCompanyProfile(PROFILE_A);
    expect(reassigned).toEqual({ error: null, activeId: PROFILE_B });
    expect(state.cookieMap.get(ACTIVE_CLIENT_COOKIE)).toBe(PROFILE_B);

    // Deleting the last remaining client clears the cookie
    setupUserDb({
      company_profiles: (q) => {
        if (q.calls[0]?.[0] === "delete") return {};
        return { data: null };
      },
    });
    const cleared = await deleteCompanyProfile(PROFILE_B);
    expect(cleared).toEqual({ error: null, activeId: null });
    expect(state.deleteCookie).toHaveBeenCalledWith(ACTIVE_CLIENT_COOKIE);
  });
});

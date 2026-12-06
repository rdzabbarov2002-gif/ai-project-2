import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fakeSupabase,
  type FakeResult,
  type RecordedQuery,
} from "./helpers/fakeSupabase";

const state = vi.hoisted(() => ({
  adminClient: null as unknown,
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => Object.assign(state.adminClient as object, { rpc: state.rpc }),
}));

const { generateShareToken, getPublicCampaignByToken, computeCampaignStatusFromItems } =
  await import("@/lib/campaigns/approval");
const { POST: postPublicReview } = await import("@/app/api/approve/[token]/review/route");

const VALID_TOKEN = "a".repeat(48);
const CAMPAIGN_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_CAMPAIGN_ID = "99999999-9999-4999-8999-999999999999";
const ITEM_1_ID = "22222222-2222-4222-8222-222222222221";
const ITEM_2_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_ITEM_ID = "88888888-8888-4888-8888-888888888888";
const NOW = new Date("2026-12-06T08:00:00Z");
const FUTURE_EXPIRY = "2027-01-05T08:00:00Z";
const PAST_EXPIRY = "2026-12-01T08:00:00Z";

function setupAdminDb(
  overrides: Record<string, (query: RecordedQuery) => FakeResult> = {},
) {
  const db = fakeSupabase({
    campaigns: () => ({
      data: {
        id: CAMPAIGN_ID,
        user_id: "secret-owner-uuid",
        company_profile_id: "secret-profile-uuid",
        title: "Winter Espresso Launch",
        goal: "Secret internal revenue target $50k",
        status: "in_review",
        days_count: 5,
        editor_notes: "Secret Anti-AI Editor internal notes",
        ai_provider: "openai",
        ai_model: "gpt-6.1-terra",
        input_tokens: 900,
        output_tokens: 1400,
        share_token: VALID_TOKEN,
        share_enabled: true,
        share_expires_at: FUTURE_EXPIRY,
        company_profiles: {
          name: "Roast & Crumb",
          forbidden_words: "game-changer, synergy",
          example_posts: "Internal reference post",
        },
      },
    }),
    campaign_items: () => ({
      data: [
        {
          id: ITEM_2_ID,
          campaign_id: CAMPAIGN_ID,
          user_id: "secret-owner-uuid",
          day_number: 2,
          channel: "telegram",
          format: "Post",
          title: "Day 2 card",
          body: "Card 2 copy",
          cta: "Order now",
          visual_idea: "Pour-over shot",
          status: "draft",
          client_comment: null,
          sort_order: 1,
        },
        {
          id: ITEM_1_ID,
          campaign_id: CAMPAIGN_ID,
          user_id: "secret-owner-uuid",
          day_number: 1,
          channel: "instagram",
          format: "Reels Script",
          title: "Day 1 card",
          body: "Card 1 copy",
          cta: "Visit us",
          visual_idea: "Espresso extraction",
          status: "approved",
          client_comment: null,
          sort_order: 0,
        },
      ],
    }),
    ...overrides,
  });

  state.adminClient = db.client;
  return db;
}

describe("Public Client Approval Links (Sprint 6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.rpc.mockResolvedValue({ data: true, error: null });
  });

  it("generates a 48-char cryptographic hex token", () => {
    const tokenA = generateShareToken();
    const tokenB = generateShareToken();
    expect(tokenA).toMatch(/^[0-9a-f]{48}$/);
    expect(tokenB).toMatch(/^[0-9a-f]{48}$/);
    expect(tokenA).not.toBe(tokenB);
  });

  it("getPublicCampaignByToken strips all private fields and orders items by day", async () => {
    const { client } = setupAdminDb();

    const view = await getPublicCampaignByToken(client, VALID_TOKEN, NOW);
    expect(view).not.toBeNull();
    expect(view).toEqual({
      id: CAMPAIGN_ID,
      title: "Winter Espresso Launch",
      status: "in_review",
      days_count: 5,
      client_name: "Roast & Crumb",
      items: [
        {
          id: ITEM_1_ID,
          day_number: 1,
          channel: "instagram",
          format: "Reels Script",
          title: "Day 1 card",
          body: "Card 1 copy",
          cta: "Visit us",
          visual_idea: "Espresso extraction",
          status: "approved",
          client_comment: null,
        },
        {
          id: ITEM_2_ID,
          day_number: 2,
          channel: "telegram",
          format: "Post",
          title: "Day 2 card",
          body: "Card 2 copy",
          cta: "Order now",
          visual_idea: "Pour-over shot",
          status: "draft",
          client_comment: null,
        },
      ],
    });

    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain("secret-owner-uuid");
    expect(serialized).not.toContain("editor_notes");
    expect(serialized).not.toContain("Secret Anti-AI Editor");
    expect(serialized).not.toContain("forbidden_words");
    expect(serialized).not.toContain("game-changer");
    expect(serialized).not.toContain("example_posts");
    expect(serialized).not.toContain("input_tokens");
    expect(serialized).not.toContain("output_tokens");
    expect(serialized).not.toContain(VALID_TOKEN);
  });

  it("getPublicCampaignByToken rejects invalid, revoked, and expired tokens", async () => {
    const { client, queries } = setupAdminDb();

    // Invalid format / too short — rejected before touching DB
    expect(await getPublicCampaignByToken(client, "short-token", NOW)).toBeNull();
    expect(
      await getPublicCampaignByToken(client, "bad token with spaces".repeat(3), NOW),
    ).toBeNull();
    expect(queries).toHaveLength(0);

    // Revoked (share_enabled = false)
    const revokedDb = setupAdminDb({
      campaigns: () => ({
        data: {
          id: CAMPAIGN_ID,
          title: "Revoked Campaign",
          status: "in_review",
          days_count: 5,
          share_enabled: false,
          share_expires_at: FUTURE_EXPIRY,
          company_profiles: { name: "Roast & Crumb" },
        },
      }),
    });
    expect(await getPublicCampaignByToken(revokedDb.client, VALID_TOKEN, NOW)).toBeNull();

    // Expired (share_expires_at <= now)
    const expiredDb = setupAdminDb({
      campaigns: () => ({
        data: {
          id: CAMPAIGN_ID,
          title: "Expired Campaign",
          status: "in_review",
          days_count: 5,
          share_enabled: true,
          share_expires_at: PAST_EXPIRY,
          company_profiles: { name: "Roast & Crumb" },
        },
      }),
    });
    expect(await getPublicCampaignByToken(expiredDb.client, VALID_TOKEN, NOW)).toBeNull();
  });

  it("POST /api/approve/[token]/review requires a non-empty comment when action === 'request_changes'", async () => {
    setupAdminDb();

    const response = await postPublicReview(
      new Request(`http://localhost:3000/api/approve/${VALID_TOKEN}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.42",
        },
        body: JSON.stringify({
          itemId: ITEM_2_ID,
          action: "request_changes",
          comment: "   ",
        }),
      }),
      { params: Promise.resolve({ token: VALID_TOKEN }) },
    );

    expect(response.status).toBe(400);
    const json = (await response.json()) as { error: { code: string } };
    expect(json.error.code).toBe("validation_error");
  });

  it("POST /api/approve/[token]/review rejects an itemId belonging to another campaign", async () => {
    setupAdminDb({
      campaign_items: (query) => {
        const isSingleLookup = query.calls.some((c) => c[0] === "maybeSingle");
        if (isSingleLookup) {
          // Simulate a row belonging to a different campaign (or null under .eq('campaign_id'))
          return {
            data: {
              id: OTHER_ITEM_ID,
              campaign_id: OTHER_CAMPAIGN_ID,
            },
          };
        }
        return { data: [] };
      },
    });

    const response = await postPublicReview(
      new Request(`http://localhost:3000/api/approve/${VALID_TOKEN}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: OTHER_ITEM_ID,
          action: "approve",
        }),
      }),
      { params: Promise.resolve({ token: VALID_TOKEN }) },
    );

    expect(response.status).toBe(404);
    const json = (await response.json()) as { error: { code: string } };
    expect(json.error.code).toBe("item_not_found");
  });

  it("POST /api/approve/[token]/review enforces rate limiting (429)", async () => {
    setupAdminDb();
    state.rpc.mockResolvedValueOnce({ data: false, error: null });

    const response = await postPublicReview(
      new Request(`http://localhost:3000/api/approve/${VALID_TOKEN}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.55",
        },
        body: JSON.stringify({
          itemId: ITEM_2_ID,
          action: "approve",
        }),
      }),
      { params: Promise.resolve({ token: VALID_TOKEN }) },
    );

    expect(response.status).toBe(429);
    const json = (await response.json()) as { error: { code: string } };
    expect(json.error.code).toBe("rate_limited");
    expect(state.rpc).toHaveBeenCalledWith(
      "take_rate_limit",
      expect.objectContaining({ p_max: 30, p_window_seconds: 900 }),
    );
  });

  it("POST /api/approve/[token]/review saves request_changes comment and transitions campaign to approved when all items are approved", async () => {
    const itemsState: Array<{
      id: string;
      campaign_id: string;
      status: string;
      client_comment: string | null;
    }> = [
      {
        id: ITEM_1_ID,
        campaign_id: CAMPAIGN_ID,
        status: "approved",
        client_comment: null,
      },
      { id: ITEM_2_ID, campaign_id: CAMPAIGN_ID, status: "draft", client_comment: null },
    ];

    const db = setupAdminDb({
      campaign_items: (query) => {
        const updateCall = query.calls.find((c) => c[0] === "update")?.[1] as
          { status: string; client_comment: string | null } | undefined;
        const eqId = query.calls.find((c) => c[0] === "eq" && c[1] === "id")?.[2] as
          string | undefined;
        if (updateCall && eqId) {
          const target = itemsState.find((i) => i.id === eqId);
          if (target) {
            target.status = updateCall.status;
            target.client_comment = updateCall.client_comment;
          }
          return { data: target ?? null };
        }
        if (query.calls.some((c) => c[0] === "maybeSingle")) {
          return { data: itemsState.find((i) => i.id === eqId) ?? null };
        }
        return { data: itemsState };
      },
    });

    // 1. Client requests changes on Item 2 -> campaignStatus stays "in_review"
    const changeRes = await postPublicReview(
      new Request(`http://localhost:3000/api/approve/${VALID_TOKEN}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: ITEM_2_ID,
          action: "request_changes",
          comment: "Make the CTA mention 10% pastry bundle",
        }),
      }),
      { params: Promise.resolve({ token: VALID_TOKEN }) },
    );
    expect(changeRes.status).toBe(200);
    expect(await changeRes.json()).toEqual({
      ok: true,
      itemStatus: "changes_requested",
      campaignStatus: "in_review",
    });
    expect(itemsState[1]?.client_comment).toBe("Make the CTA mention 10% pastry bundle");

    // 2. Client approves Item 2 (Item 1 is already approved) -> campaignStatus becomes "approved"
    const approveRes = await postPublicReview(
      new Request(`http://localhost:3000/api/approve/${VALID_TOKEN}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: ITEM_2_ID,
          action: "approve",
        }),
      }),
      { params: Promise.resolve({ token: VALID_TOKEN }) },
    );
    expect(approveRes.status).toBe(200);
    expect(await approveRes.json()).toEqual({
      ok: true,
      itemStatus: "approved",
      campaignStatus: "approved",
    });
    expect(itemsState[1]?.client_comment).toBeNull();

    const campaignUpdates = db.queries.filter(
      (q) => q.table === "campaigns" && q.calls.some((c) => c[0] === "update"),
    );
    expect(campaignUpdates.at(-1)?.calls[0]).toEqual(["update", { status: "approved" }]);

    expect(computeCampaignStatusFromItems(["approved", "approved"])).toBe("approved");
    expect(computeCampaignStatusFromItems(["approved", "changes_requested"])).toBe(
      "in_review",
    );
    expect(computeCampaignStatusFromItems([])).toBe("in_review");
  });
});

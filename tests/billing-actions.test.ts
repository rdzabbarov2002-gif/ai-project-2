import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";
import {
  fakeSupabase,
  type FakeResult,
  type RecordedQuery,
} from "./helpers/fakeSupabase";

class RedirectError extends Error {
  constructor(public readonly url: string) {
    super(`NEXT_REDIRECT:${url}`);
  }
}

const state = vi.hoisted(() => ({
  user: { id: "user-1", email: "user@example.com" },
  adminClient: null as unknown,
  deleteUser: vi.fn(),
  signOut: vi.fn(),
  track: vi.fn(async () => {}),
  stripe: {
    customers: {
      del: vi.fn(),
      create: vi.fn(),
    },
    subscriptions: {
      list: vi.fn(),
    },
    prices: {
      list: vi.fn(),
    },
    checkout: {
      sessions: {
        create: vi.fn(),
      },
    },
    billingPortal: {
      sessions: {
        create: vi.fn(),
      },
    },
  },
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
}));

vi.mock("@/lib/supabase/auth", () => ({
  requireUser: async () => state.user,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { signOut: state.signOut },
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () =>
    Object.assign(state.adminClient as object, {
      auth: { admin: { deleteUser: state.deleteUser } },
    }),
}));

vi.mock("@/lib/billing/stripe", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/billing/stripe")>();
  return {
    ...actual,
    stripe: () => state.stripe,
  };
});

vi.mock("@/lib/site-url", () => ({
  getSiteUrl: async () => "https://app.example.com",
}));

vi.mock("@/lib/analytics", () => ({
  track: state.track,
}));

vi.mock("@/lib/i18n/server", async () => {
  const { en } = await import("@/lib/i18n/messages/en");
  return { getMessages: async () => en };
});

const { startCheckout, deleteAccount } =
  await import("@/app/(auth)/settings/billing/actions");

function setupAdminDb(
  handlers: Record<string, (query: RecordedQuery) => FakeResult> = {},
) {
  const db = fakeSupabase({
    billing_customers: () => ({ data: { stripe_customer_id: "cus_123" } }),
    subscriptions: () => ({ data: [] }),
    ...handlers,
  });
  state.adminClient = db.client;
  return db.queries;
}

function makePlanForm(plan: string): FormData {
  const form = new FormData();
  form.set("plan", plan);
  return form;
}

describe("billing server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
    vi.stubEnv("BILLING_ENABLED", "true");
    vi.stubEnv("STRIPE_AUTOMATIC_TAX", "");

    state.deleteUser.mockResolvedValue({ error: null });
    state.signOut.mockResolvedValue({ error: null });
    state.stripe.customers.del.mockResolvedValue({ id: "cus_123", deleted: true });
    state.stripe.subscriptions.list.mockResolvedValue({ data: [] });
    state.stripe.prices.list.mockResolvedValue({ data: [{ id: "price_pro_1" }] });
    state.stripe.checkout.sessions.create.mockResolvedValue({
      url: "https://checkout.stripe.com/c/pay/cs_test_1",
    });
    state.stripe.billingPortal.sessions.create.mockResolvedValue({
      url: "https://billing.stripe.com/p/session/bps_test_1",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("omits automatic_tax by default, appends session_id to success_url, and passes an idempotencyKey", async () => {
    setupAdminDb();

    await expect(startCheckout(makePlanForm("pro"))).rejects.toEqual(
      new RedirectError("https://checkout.stripe.com/c/pay/cs_test_1"),
    );

    expect(state.stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
    const [params, options] = state.stripe.checkout.sessions.create.mock.calls[0]!;
    expect(params).not.toHaveProperty("automatic_tax");
    expect(params.success_url).toBe(
      "https://app.example.com/settings/billing?checkout=success&session_id={CHECKOUT_SESSION_ID}",
    );
    expect(options).toEqual({
      idempotencyKey: expect.stringMatching(/^checkout-user-1-pro-\d+$/),
    });
  });

  it("enables automatic_tax only when STRIPE_AUTOMATIC_TAX is true", async () => {
    vi.stubEnv("STRIPE_AUTOMATIC_TAX", "true");
    setupAdminDb();

    await expect(startCheckout(makePlanForm("pro"))).rejects.toEqual(
      new RedirectError("https://checkout.stripe.com/c/pay/cs_test_1"),
    );

    const [params] = state.stripe.checkout.sessions.create.mock.calls[0]!;
    expect(params.automatic_tax).toEqual({ enabled: true });
  });

  it("redirects to Billing Portal instead of starting Checkout when a local subscription is paused", async () => {
    setupAdminDb({
      subscriptions: () => ({ data: [{ status: "paused" }] }),
    });

    await expect(startCheckout(makePlanForm("pro"))).rejects.toEqual(
      new RedirectError("https://billing.stripe.com/p/session/bps_test_1"),
    );

    expect(state.stripe.checkout.sessions.create).not.toHaveBeenCalled();
    expect(state.stripe.billingPortal.sessions.create).toHaveBeenCalledWith({
      customer: "cus_123",
      return_url: "https://app.example.com/settings/billing",
    });
  });

  it("redirects to Billing Portal when Stripe reports an existing paused subscription", async () => {
    setupAdminDb({ subscriptions: () => ({ data: [] }) });
    state.stripe.subscriptions.list.mockResolvedValue({
      data: [{ id: "sub_paused", status: "paused" }],
    });

    await expect(startCheckout(makePlanForm("pro"))).rejects.toEqual(
      new RedirectError("https://billing.stripe.com/p/session/bps_test_1"),
    );

    expect(state.stripe.subscriptions.list).toHaveBeenCalledWith({
      customer: "cus_123",
      status: "all",
      limit: 10,
    });
    expect(state.stripe.checkout.sessions.create).not.toHaveBeenCalled();
    expect(state.stripe.billingPortal.sessions.create).toHaveBeenCalledTimes(1);
  });

  it("continues deleting the Supabase account when Stripe returns resource_missing", async () => {
    setupAdminDb();
    state.stripe.customers.del.mockRejectedValue(
      new Stripe.errors.StripeInvalidRequestError({
        code: "resource_missing",
        message: "No such customer: 'cus_123'",
        type: "invalid_request_error",
      }),
    );

    await expect(deleteAccount()).rejects.toEqual(new RedirectError("/"));

    expect(state.stripe.customers.del).toHaveBeenCalledWith("cus_123");
    expect(state.deleteUser).toHaveBeenCalledWith("user-1");
    expect(state.signOut).toHaveBeenCalledTimes(1);
    expect(state.track).toHaveBeenCalledWith("account_deleted", "user-1");
  });

  it("aborts account deletion on unexpected Stripe errors", async () => {
    setupAdminDb();
    state.stripe.customers.del.mockRejectedValue(new Error("Stripe unavailable"));

    const result = await deleteAccount();

    expect(result.error).toBeTruthy();
    expect(state.deleteUser).not.toHaveBeenCalled();
    expect(state.signOut).not.toHaveBeenCalled();
  });
});

import { expect, test } from "@playwright/test";
import {
  adminInsert,
  adminSelect,
  createUser,
  emailLink,
  signIn,
  uniqueEmail,
} from "./helpers";

/**
 * In a browser, against the local Supabase stack and a stand-in for the
 * AI provider (e2e/mock-ai.mjs):
 * - sign-up with email confirmation, sign-in, sign-out, legacy /dashboard →
 *   /campaigns redirect, password reset and account deletion;
 * - the core SMM workflow: homepage quick-start goal → /register?next=/campaigns&goal=…
 *   → pre-filled /campaigns → Weekly Campaign Agent → no-login /approve/[token]
 *   client portal → 1-click AI revision from client feedback;
 * - the server's two limits on /api/agent/campaign: monthly allowance and
 *   per-minute rate limit.
 */

test("sign up, confirm the email, sign out and sign back in", async ({ page }) => {
  const email = uniqueEmail("signup");
  const password = "e2e-password-1";

  await page.goto("/register");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder(/Password/).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/register\/check-email$/);

  await page.goto(await emailLink(email));
  await expect(page).toHaveURL(/\/onboarding$/);

  await page.locator("button:visible", { hasText: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);

  await signIn(page, email, password);
  // /dashboard redirects cleanly into /campaigns.
  await expect(page).toHaveURL(/\/campaigns$/);
});

test("a protected page sends you to sign in, then back to it", async ({ page }) => {
  const email = uniqueEmail("next");
  const password = "e2e-password-1";
  await createUser(email, password);

  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/);
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/profile$/);
});

test("reset a forgotten password by email", async ({ page }) => {
  const email = uniqueEmail("reset");
  await createUser(email, "old-password-1");

  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByPlaceholder("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  const link = await emailLink(email);
  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByPlaceholder(/New password/).fill("new-password-2");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page).toHaveURL(/\/campaigns$/);

  // The link works once; opened again, it says so and offers a new one.
  await page.goto(link);
  await expect(page).toHaveURL(/\/forgot-password\?error=expired(#|$)/);
  await expect(page.getByText("That reset link is invalid or has expired")).toBeVisible();
  await page.goto("/campaigns");

  await page.locator("button:visible", { hasText: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/login");
  await signIn(page, email, "old-password-1");
  await expect(page.getByText(/invalid/i)).toBeVisible();
  // React resets a form after its action runs; the email must survive it.
  await expect(page.getByPlaceholder("Email")).toHaveValue(email);
  await signIn(page, email, "new-password-2");
  await expect(page).toHaveURL(/\/campaigns$/);
});

test("delete the account", async ({ page }) => {
  const email = uniqueEmail("delete");
  const password = "e2e-password-1";
  await createUser(email, password);

  await page.goto("/login?next=/settings/billing");
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/settings\/billing$/);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/login");
  await signIn(page, email, password);
  await expect(page.getByText(/invalid/i)).toBeVisible();
});

test("hero goal prefills Weekly Campaign Agent, shares public approval link, and applies client feedback with AI", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("campaign");
  const password = "e2e-password-1";
  const userId = await createUser(email, password);
  await adminInsert("company_profiles", {
    user_id: userId,
    name: "North Roast Coffee",
    niche: "Specialty coffee shop",
    tone_of_voice: "Warm, concise",
  });

  // Guest homepage quick-start routes to /register?next=/campaigns&goal=…
  const goal = "Launch autumn coffee menu with 15% morning discount";
  await page.goto("/");
  await page.getByLabel("Describe your client and weekly goal").fill(goal);
  await page.getByRole("button", { name: "Build Weekly Campaign" }).click();
  await expect(page).toHaveURL(/\/register\?next=(\/|%2F)campaigns&goal=/);

  // Follow the Sign in link on /register; goal stays attached through login.
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/campaigns\?goal=/);
  await expect(page.getByLabel("Campaign goal or promo focus")).toHaveValue(goal);

  // Generate a 5-day campaign pack via the Weekly Campaign Agent.
  await page.getByRole("button", { name: "5 days" }).click();
  await page.getByRole("button", { name: "Generate campaign pack" }).click();
  await expect(page).toHaveURL(/\/campaigns\/[0-9a-f-]+$/);
  await expect(
    page.getByRole("heading", { name: "E2E Weekly Campaign Pack" }),
  ).toBeVisible();
  await page.getByText("AI Editor Notes (what the Anti-AI step improved)").click();
  await expect(
    page.getByText("Removed generic AI clichés and sharpened CTAs for every card."),
  ).toBeVisible();

  // Create a public Client Approval link and open it in an unauthenticated context.
  await page.getByRole("button", { name: "Create Approval Link" }).click();
  const previewLink = page.getByRole("link", { name: "Preview" });
  await expect(previewLink).toBeVisible();
  const approvalPath = await previewLink.getAttribute("href");
  expect(approvalPath).toMatch(/^\/approve\/[0-9a-f]{48}$/);

  const clientContext = await browser.newContext();
  const clientPage = await clientContext.newPage();
  await clientPage.goto(new URL(approvalPath!, page.url()).toString());
  await expect(
    clientPage.getByRole("heading", { name: "E2E Weekly Campaign Pack" }),
  ).toBeVisible();
  await expect(clientPage.getByText("Approved 0 of 5")).toBeVisible();

  // Client approves Day 1 and requests changes on Day 2.
  await clientPage.getByRole("button", { name: "Approve" }).first().click();
  await expect(clientPage.getByText("Approved 1 of 5")).toBeVisible();

  await clientPage.getByRole("button", { name: "Request changes" }).nth(1).click();
  await clientPage
    .getByLabel("Comment for your SMM specialist")
    .fill("Change discount to 10% and keep it shorter");
  await clientPage.getByRole("button", { name: "Send comment" }).click();
  await expect(
    clientPage.getByText("Change discount to 10% and keep it shorter"),
  ).toBeVisible();
  await clientContext.close();

  // Back in the SMM workspace: see the client comment and apply it with 1-click AI.
  await page.reload();
  await expect(
    page.getByText("Change discount to 10% and keep it shorter"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Apply client feedback with AI" }).click();
  await expect(page.getByText("Rewritten Card From Feedback")).toBeVisible();
});

test("new user can launch a Russian campaign and replay a lost response for one slot", async ({
  page,
}) => {
  const email = uniqueEmail("no-profile");
  const userId = await createUser(email, "e2e-password-1");
  await page.goto("/login");
  await signIn(page, email, "e2e-password-1");
  await expect(page).toHaveURL(/\/campaigns$/);
  await page.getByLabel("Campaign goal or promo focus").fill("Запуск кофейни");
  await page
    .getByRole("group", { name: "Output language" })
    .getByRole("button", { name: "RU", exact: true })
    .click();
  const submitted = page.waitForRequest(
    (req) => req.method() === "POST" && req.url().endsWith("/api/agent/campaign"),
  );
  await page.getByRole("button", { name: "Generate campaign pack" }).click();
  const data = (await submitted).postDataJSON();
  await expect(page).toHaveURL(/\/campaigns\/[0-9a-f-]+$/);
  const replay = await page.request.post("/api/agent/campaign", { data });
  expect(replay.status()).toBe(200);
  const result = await replay.json();
  expect(page.url()).toMatch(new RegExp(result.campaignId + "$"));
  expect(result.campaign.company_profile_id).toBeNull();
  expect(result.items).toHaveLength(7);
  expect(
    await adminSelect("usage_counters", "select=generations_count&user_id=eq." + userId),
  ).toEqual([{ generations_count: 1 }]);
});

test("retrying the mounted form after switching clients does not replay the previous campaign", async ({
  page,
}) => {
  const email = uniqueEmail("switch-client-retry");
  const password = "e2e-password-1";
  const userId = await createUser(email, password);
  const firstProfile = crypto.randomUUID();
  const secondProfile = crypto.randomUUID();
  await adminInsert("company_profiles", {
    id: firstProfile,
    user_id: userId,
    name: "First roaster",
  });
  await adminInsert("company_profiles", {
    id: secondProfile,
    user_id: userId,
    name: "Second roaster",
  });
  await page
    .context()
    .addCookies([
      { name: "active_client_id", value: firstProfile, url: "http://localhost:3000" },
    ]);
  await page.goto("/login");
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/campaigns$/);

  const client = page.getByRole("combobox", { name: "Switch active client" });
  await expect(client).toHaveValue(firstProfile);
  const goal = page.getByLabel("Campaign goal or promo focus");
  const submit = page.getByRole("button", { name: "Generate campaign pack" });
  await goal.fill("Launch our new coffee menu");

  let firstBody: unknown;
  let firstCampaignId: string | undefined;
  await page.route(
    "**/api/agent/campaign",
    async (route) => {
      firstBody = route.request().postDataJSON();
      const response = await route.fetch();
      expect(response.ok()).toBe(true);
      const result = await response.json();
      expect(result.campaign.company_profile_id).toBe(firstProfile);
      firstCampaignId = result.campaignId;
      await route.abort();
    },
    { times: 1 },
  );
  await submit.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Network error." }),
  ).toBeVisible();

  await client.selectOption(secondProfile);
  await expect(client).toHaveValue(secondProfile);
  await expect(client).toBeEnabled();
  await expect(goal).toHaveValue("Launch our new coffee menu");

  const retried = page.waitForResponse((response) =>
    response.url().endsWith("/api/agent/campaign"),
  );
  await submit.click();
  const response = await retried;
  expect(response.request().postDataJSON()).toEqual(firstBody);
  expect(response.ok()).toBe(true);
  const result = await response.json();
  expect(result.campaign.company_profile_id).toBe(secondProfile);
  expect(result.campaignId).not.toBe(firstCampaignId);
  await expect(page).toHaveURL(new RegExp("/campaigns/" + result.campaignId + "$"));
  expect(
    await adminSelect("usage_counters", "select=generations_count&user_id=eq." + userId),
  ).toEqual([{ generations_count: 2 }]);
});

test("the server refuses a campaign run over the plan's monthly limit", async ({
  page,
}) => {
  const email = uniqueEmail("limit");
  const password = "e2e-password-1";
  const userId = await createUser(email, password);

  // Use up this month's Free allowance directly in the database.
  const [free] = await adminSelect<{ max_generations_per_month: number }>(
    "plan_limits",
    "select=max_generations_per_month,plans!inner(slug)&plans.slug=eq.free",
  );
  const now = new Date();
  const month = (offset: number) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))
      .toISOString()
      .slice(0, 10);
  await adminInsert("usage_counters", {
    user_id: userId,
    period_start: month(0),
    period_end: month(1),
    generations_count: free!.max_generations_per_month,
  });

  await page.goto("/login");
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/campaigns$/);

  const res = await page.request.post("/api/agent/campaign", {
    data: { goal: "Promote weekend brunch menu", daysCount: 5, language: "en" },
  });
  expect(res.status()).toBe(429);
  expect((await res.json()).error.code).toBe("usage_limit_reached");
});

test("the seventh campaign run within a minute is rate limited", async ({ page }) => {
  const email = uniqueEmail("burst");
  const password = "e2e-password-1";
  await createUser(email, password);

  await page.goto("/login");
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/campaigns$/);

  const statuses: number[] = [];
  for (let i = 0; i < 7; i++) {
    const res = await page.request.post("/api/agent/campaign", {
      data: {
        goal: `Promote autumn roast drop #${i + 1}`,
        daysCount: 5,
        language: "en",
      },
    });
    statuses.push(res.status());
    if (res.status() === 429) expect((await res.json()).error.code).toBe("rate_limited");
  }
  expect(statuses).toEqual([200, 200, 200, 200, 200, 200, 429]);
});

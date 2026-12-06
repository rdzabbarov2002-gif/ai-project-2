import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createUser, uniqueEmail } from "./helpers";

/**
 * The interface in Russian (lib/i18n): switching there and back, what a
 * guest and signed-in user see across the focused SMM workspace, and —
 * Russian words being longer — the same accessibility and phone-width
 * checks as e2e/a11y.spec.ts.
 */

test("switch to Russian and back; the choice sticks across pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Weekly SMM campaigns built on your client's Brand Brain",
  );

  await page.getByRole("button", { name: "Switch to Russian" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Недельные SMM-кампании по Brand Brain вашего клиента",
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");

  // A new page load reads the cookie on the server.
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Цены");

  // Sign-in has no header: the switch is under the form.
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Вход");
  await page.getByRole("button", { name: "Переключить на английский" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Weekly SMM campaigns built on your client's Brand Brain",
  );
});

test.describe("in Russian", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([{ name: "amw_locale", value: "ru", url: baseURL! }]);
  });

  test("renders the Russian hero quick-start, 3-item signed-in nav, and pre-filled campaigns form", async ({
    page,
  }) => {
    const goal = "Запуск осеннего меню кофейни со скидкой 15%";
    await page.goto("/");
    await page.getByLabel("Опишите клиента и цель кампании на неделю").fill(goal);
    await page.getByRole("button", { name: "Собрать кампанию" }).click();
    await expect(page).toHaveURL(/\/register\?next=(\/|%2F)campaigns&goal=/);

    const email = uniqueEmail("i18n-ru");
    const password = "e2e-password-1";
    await createUser(email, password);
    await page.getByRole("link", { name: "Войти" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Вход");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Пароль").fill(password);
    await page.getByRole("button", { name: "Войти" }).click();

    await expect(page).toHaveURL(/\/campaigns\?goal=/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Кампании на неделю",
    );
    await expect(page.getByLabel("Цель кампании или инфоповод")).toHaveValue(goal);

    // Signed-in navigation exposes exactly the 3 focused sections in Russian.
    const navLinks = page.locator("aside nav a");
    await expect(navLinks).toHaveText(["Кампании", "Клиенты", "Тариф"]);
  });

  test.describe("at 360px", () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test("guest pages have no serious accessibility problem and don't scroll sideways", async ({
      page,
    }) => {
      for (const path of [
        "/",
        "/pricing",
        "/faq",
        "/login",
        "/register",
        "/privacy",
        "/approve/000000000000000000000000000000000000000000000000",
      ]) {
        await page.goto(path);
        await expect(page.locator("h1").first()).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("lang", "ru");

        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        const blocking = violations
          .filter(
            (violation) =>
              violation.impact === "critical" || violation.impact === "serious",
          )
          .map(
            (violation) =>
              `${violation.id}: ${violation.nodes.map((node) => node.target).join(", ")}`,
          );
        expect(blocking, `${path}: critical or serious accessibility violations`).toEqual(
          [],
        );

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${path} scrolls sideways at 360px`).toBeLessThanOrEqual(0);
      }
    });
  });
});

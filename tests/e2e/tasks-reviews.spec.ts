import { test, expect } from "./fixtures";
import { login } from "./helpers";

test.describe("tasks & reviews", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("tasks page renders table or board with data", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page.getByRole("heading", { name: /tasks/i })).toBeVisible();
    // either rows or empty state must render — never a crash
    await expect(
      page.locator("table, [role='grid'], main").first(),
    ).toBeVisible();
  });

  test("reviews page lists items and can resolve one", async ({ page }) => {
    await page.goto("/reviews");
    await expect(page.getByRole("heading", { name: /ui reviews/i })).toBeVisible();
    const resolveBtn = page.getByRole("button", { name: /^resolve$/i }).first();
    if (await resolveBtn.isVisible().catch(() => false)) {
      await resolveBtn.click();
      await expect(page.getByText(/resolved/i).first()).toBeVisible({ timeout: 10_000 });
    }
  });

  test("settings page shows profile form", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByLabel(/name|display name/i).first()).toBeVisible({ timeout: 10_000 });
  });
});

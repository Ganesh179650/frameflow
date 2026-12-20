import { test, expect } from "./fixtures";
import { login } from "./helpers";

test.describe("projects", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("create a project via the dialog", async ({ page }) => {
    test.setTimeout(90_000);
    const name = `E2E Project ${Date.now()}`;
    await page.goto("/projects");
    await page.getByRole("button", { name: "New project" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Project name").fill(name);
    await dialog.locator("#p-client").click();
    await page.getByRole("option").first().click();
    await dialog.getByRole("button", { name: "Create project" }).click();
    // success is signalled by the toast; then the card appears in the grid
    await expect(page.getByText("Project created")).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByRole("link", { name }).or(page.getByText(name)).first(),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("search filters the project list", async ({ page }) => {
    await page.goto("/projects");
    const search = page.locator("#main-content").getByPlaceholder(/search/i);
    await search.fill("zzz-no-such-project-zzz");
    await expect(page.getByText(/no projects|no results|nothing/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("project detail page loads with tabs", async ({ page }) => {
    await page.goto("/projects");
    const firstLink = page.locator('a[href^="/projects/"]').first();
    await expect(firstLink).toBeVisible({ timeout: 15_000 });
    await firstLink.click();
    await expect(page).toHaveURL(/\/projects\/[a-f0-9]+/, { timeout: 20_000 });
    await expect(page.getByRole("tab", { name: /tasks/i })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: /ui reviews/i })).toBeVisible();
  });
});

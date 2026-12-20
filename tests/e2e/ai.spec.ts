import { test, expect } from "./fixtures";
import { login } from "./helpers";

/** SSE body mimicking /api/ai/chat */
const sseBody = [
  'event: meta\ndata: {"conversationId":"e2e-convo"}\n\n',
  'event: token\ndata: {"text":"Based on your data, "}\n\n',
  'event: token\ndata: {"text":"**2 projects** are at risk this week."}\n\n',
  'event: done\ndata: {"conversationId":"e2e-convo","length":60}\n\n',
].join("");

test.describe("AI assistant (mocked provider)", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/ai/chat", (route) =>
      route.fulfill({
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
        body: sseBody,
      }),
    );
    await login(page);
  });

  test("streams a response into the chat", async ({ page }) => {
    await page.goto("/assistant");
    await page.getByLabel("Message the assistant").fill("What is at risk?");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText(/2 projects.*at risk/i)).toBeVisible({ timeout: 15_000 });
    // user message bubble rendered
    await expect(page.getByText("What is at risk?")).toBeVisible();
  });

  test("suggested prompt buttons exist", async ({ page }) => {
    await page.goto("/assistant");
    await expect(page.getByRole("button", { name: /what is at risk/i })).toBeVisible();
  });
});

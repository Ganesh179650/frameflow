import { test as base, expect } from "@playwright/test";

/**
 * Test fixture: assigns each test a unique X-Forwarded-For IP so the app's
 * per-IP rate limits (login, register, AI) don't trip across the suite.
 * Playwright creates a fresh browser context per test, so headers set here
 * apply to every request that test makes.
 */
export const test = base.extend<{ ip: string }>({
  ip: [
    async ({ context }, use, testInfo) => {
      // deterministic pseudo-random last octet from the test id
      let h = 0;
      for (const ch of testInfo.testId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const ip = `198.51.100.${(h % 200) + 1}`;
      await context.setExtraHTTPHeaders({ "x-forwarded-for": ip });
      await use(ip);
    },
    { auto: true },
  ],
});

export { expect };

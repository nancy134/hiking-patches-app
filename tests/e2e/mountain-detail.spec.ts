import { test, expect } from "@playwright/test";

// Mount Liberty in the dev sandbox: attached to several patches.
const MOUNTAIN_ID = "abec930e-e6e2-4c94-b262-a617646740ea";

test.describe("Mountain detail page (public)", () => {
  test("lists the patches the mountain counts toward and links to them", async ({ page }) => {
    await page.goto(`/mountain/${MOUNTAIN_ID}`);
    await expect(page.locator("h1")).toHaveText("Mount Liberty", { timeout: 15000 });

    const section = page.getByTestId("mountain-patches");
    await expect(section).toBeVisible({ timeout: 10000 });

    const link = section.getByRole("link", { name: "Northeast 111", exact: true });
    await expect(link).toHaveAttribute("href", /^\/patch\/.+/);
    await link.click();
    await expect(page.locator("h1")).toHaveText("Northeast 111", { timeout: 15000 });
  });
});

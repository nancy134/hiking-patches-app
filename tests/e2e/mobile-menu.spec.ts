import { test, expect } from "@playwright/test";

test.describe("Header menu on a phone", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("opens, navigates and closes", async ({ page }) => {
    await page.goto("/about");
    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "Safety" })).toBeHidden();

    await header.getByRole("button", { name: "Open menu" }).click();
    await header.getByRole("link", { name: "Safety" }).click();
    await expect(page).toHaveURL(/\/safety$/, { timeout: 15000 });
    await expect(header.getByRole("link", { name: "Safety" })).toBeHidden();
  });

  test("sign-in opens from the menu", async ({ page }) => {
    await page.goto("/about");
    const header = page.locator("header");
    await header.getByRole("button", { name: "Open menu" }).click();
    await header.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("input[name='username']")).toBeVisible();
  });
});

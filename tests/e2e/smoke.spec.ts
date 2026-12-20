import { expect, test } from "@playwright/test";

test.describe("Taawun core smoke flows", () => {
  test("home loads cleanly with prayer hero and no horizontal overflow", async ({ page }) => {
    await page.goto("/?skipSplash=1");
    await expect(page.getByText(/Assalamu alaikum/i)).toBeVisible();
    await expect(page.getByLabel("Next prayer countdown")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test("find and view a business in directory", async ({ page }) => {
    await page.goto("/explore/search?q=plumber");
    await expect(page.getByText("Demo PipeFix Plumbing")).toBeVisible();
    await page.getByText("Demo PipeFix Plumbing").first().click();
    await expect(page.getByRole("link", { name: "Call" })).toBeVisible();
  });

  test("charity hub opens zakat calculator and need-help privacy banner", async ({ page }) => {
    await page.goto("/charity");
    await expect(page.getByText("Give with trust")).toBeVisible();
    await page.getByText("Zakat calculator").click();
    await expect(page.getByText("Estimated Zakat due")).toBeVisible();
    await page.goto("/charity/need-help");
    await expect(page.getByText(/shared only with the masjid/i)).toBeVisible();
  });

  test("masjid prayer times and masjid profile", async ({ page }) => {
    await page.goto("/masjid");
    await expect(page.getByText("Calculated times")).toBeVisible();
    await expect(page.getByText("Demo Noor Masjid (Vasai West)").first()).toBeVisible();
    await page.getByText("Demo Noor Masjid (Vasai West)").first().click();
    await expect(page.getByText("Jamaat timings")).toBeVisible();
  });
});

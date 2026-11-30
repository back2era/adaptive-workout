import { expect, type Page } from "@playwright/test";

export async function previewGuestPlan(page: Page) {
  await page.goto("/onboarding/");
  await page.getByTestId("screening-clear").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("preset-homeDumbbell").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("onboarding-next").click();
  await expect(page.getByTestId("activate-plan")).toBeVisible();
}

export async function createGuestPlan(page: Page) {
  await previewGuestPlan(page);
  await page.getByTestId("activate-plan").click();
  await expect(page).toHaveURL(/\/plan\//);
}

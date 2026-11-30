import { expect, type Page } from "@playwright/test";

export async function previewGuestPlan(page: Page) {
  await page.goto("/onboarding/");
  await page.getByTestId("age-input").fill("32");
  await page.getByTestId("screening").selectOption("clear");
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("minutes").fill("35");
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("equipment-dumbbell").check();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("onboarding-next").click();
  await expect(page.getByTestId("activate-plan")).toBeVisible();
}

export async function createGuestPlan(page: Page) {
  await previewGuestPlan(page);
  await page.getByTestId("activate-plan").click();
  await expect(page).toHaveURL(/\/plan\//);
}

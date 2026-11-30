import { expect, test } from "@playwright/test";
import { createGuestPlan, previewGuestPlan } from "./helpers";

test("explains the three-split conflict while leaving protection selected", async ({ page }) => {
  await page.goto("/onboarding/");
  await page.getByTestId("goal-strength").click();
  await page.getByTestId("exp-advanced").click();
  await page.getByTestId("screening-clear").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("preset-gym").click();
  await page.locator("summary").filter({ hasText: "微调具体器械" }).click();
  await page.getByTestId("equipment-safeties").uncheck();
  await page.getByTestId("split-threeSplit").click();
  await page.getByTestId("minutes-75").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("priority-back").click();
  await page.getByTestId("region-knee").check();
  await page.getByTestId("region-wrist").check();
  await page.getByTestId("onboarding-next").click();

  const result = page.getByRole("alert").filter({ hasText: "当前条件下无法生成计划" });
  await expect(result).toContainText("腿部与肩");
  await expect(result).toContainText("膝盖保护、手腕保护");
  await expect(result).not.toContainText("增加单次时间");
  await expect(page.getByTestId("activate-plan")).toHaveCount(0);
  await page.getByRole("button", { name: "上一步" }).click();
  await expect(page.getByTestId("region-knee")).toBeChecked();
  await expect(page.getByTestId("region-wrist")).toBeChecked();
});

test("shows the actual reduced cycle and asks before applying a limited adjustment", async ({ page }) => {
  await page.goto("/onboarding/");
  await page.getByTestId("screening-clear").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("preset-gym").click();
  await page.getByTestId("split-twoSplit").click();
  await page.getByTestId("minutes-60").click();
  await page.getByTestId("onboarding-next").click();
  await page.getByTestId("region-knee").check();
  await page.getByTestId("onboarding-next").click();
  await expect(page.getByText("受限训练循环", { exact: true })).toBeVisible();
  await expect(page.getByTestId("plan-cycle-1")).toBeVisible();
  await expect(page.getByTestId("plan-cycle-2")).toHaveCount(0);
  await page.getByRole("button", { name: "启用受限方案" }).click();
  await expect(page).toHaveURL(/\/plan\//);

  await page.getByRole("button", { name: "五分化", exact: true }).click();
  const proposal = page.getByRole("region", { name: "受限方案预览" });
  await expect(proposal.getByTestId("plan-cycle-2")).toBeVisible();
  await expect(proposal.getByTestId("start-selected-day")).toHaveCount(0);
  await proposal.getByRole("button", { name: "保留当前计划" }).click();
  await expect(page.getByTestId("plan-cycle-2")).toHaveCount(0);
});

test("all eight pages are available by direct navigation", async ({ page }) => {
  const routes = [
    ["/", "你的目标。"], ["/onboarding/", "目标与基础"], ["/dashboard/", "训练概览"],
    ["/plan/", "训练计划"], ["/workout/", "训练记录"], ["/analytics/", "训练分析"],
    ["/library/", "动作库"], ["/settings/", "设置"],
  ] as const;
  for (const [route, title] of routes) {
    const response = await page.goto(route);
    expect(response?.ok(), route).toBe(true);
    await expect(page.locator("h1")).toContainText(title);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), route).toBe(true);
  }
});

test("keyboard navigation, English, and dark theme persist", async ({ page, browserName }) => {
  await page.goto("/");
  const skipToContent = page.getByRole("link", { name: "跳到主要内容" });
  if (browserName === "webkit") await skipToContent.focus();
  else await page.keyboard.press("Tab");
  await expect(skipToContent).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
  await page.getByRole("button", { name: "切换至英文" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("h1")).toContainText("your terms.");
  await page.goto("/settings/");
  await page.getByTestId("theme-dark").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("h1")).toContainText("Settings");
});

test("exercise catalog filters by bilingual search and equipment", async ({ page }) => {
  await page.goto("/library/");
  await page.getByTestId("exercise-search").fill("Dumbbell Curl");
  await expect(page.getByText("哑铃弯举", { exact: true })).toBeVisible();
  await page.getByText("哑铃弯举", { exact: true }).click();
  await expect(page.locator('img[src="/exercises/dumbbell-curl/0.jpg"]').first()).toBeVisible();
  await expect(page.locator('img[src="/exercises/dumbbell-curl/1.jpg"]')).toBeVisible();
  await page.getByTestId("exercise-equipment").selectOption("band");
  await expect(page.getByText("哑铃弯举", { exact: true })).toHaveCount(0);
});

test("settings require confirmation before clearing training data", async ({ page }) => {
  await createGuestPlan(page);
  await page.goto("/settings/");
  await page.getByTestId("clear-local-data").click();
  await expect(page.getByTestId("confirm-clear-local-data")).toBeVisible();
  await page.getByTestId("confirm-clear-local-data").click();
  await expect(page.getByTestId("clear-local-success")).toBeVisible();
  await page.goto("/plan/");
  await expect(page.getByRole("heading", { name: "还没有训练计划" })).toBeVisible();
});

test("screening warning blocks a previous plan", async ({ page }) => {
  await createGuestPlan(page);
  await page.goto("/onboarding/");
  await page.getByTestId("screening-flagged").click();
  await page.getByTestId("onboarding-next").click();
  await expect(page.getByRole("alert").filter({ hasText: "暂停训练计划" })).toBeVisible();
  await page.goto("/workout/");
  await expect(page.getByTestId("workout-pain-paused")).toBeVisible();
});

test("a returning user outside the age range cannot start an old plan", async ({ page }) => {
  await createGuestPlan(page);
  await page.goto("/onboarding/");
  await page.getByTestId("age-confirm").uncheck();
  await page.getByTestId("screening-clear").click();
  await page.getByTestId("onboarding-next").click();
  await expect(page.getByRole("alert").filter({ hasText: "18–64" })).toBeVisible();
  await page.goto("/workout/");
  await expect(page.getByTestId("workout-pain-paused")).toBeVisible();
});

test("reloading another tab invalidates a preview after clearing its local data", async ({ page, context }) => {
  await createGuestPlan(page);
  await previewGuestPlan(page);
  const settings = await context.newPage();
  await settings.goto("/settings/");
  await settings.getByTestId("clear-local-data").click();
  await settings.getByTestId("confirm-clear-local-data").click();
  await expect(settings.getByTestId("clear-local-success")).toBeVisible();
  await page.getByRole("button", { name: "重新载入数据" }).click();
  await expect(page.getByRole("heading", { name: "目标与基础" })).toBeVisible();
  await expect(page.getByTestId("activate-plan")).toHaveCount(0);
});

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createGuestPlan, previewGuestPlan } from './helpers';

async function openWorkout(page: Page) {
  await createGuestPlan(page);
  await page.goto('/workout/');
  await page.getByTestId('start-workout').click();
  await expect(page.getByTestId('active-exercise')).toBeVisible();
}

async function confirmSet(page: Page, note?: string) {
  const weight = page.getByTestId('set-weight');
  if (await weight.isVisible()) await weight.fill('8.5');
  await page.getByTestId('set-reps').fill('9');
  if (note) {
    await page.locator('summary').filter({ hasText: '记录 RIR、疲劳和备注' }).click();
    await page.locator('[name=rir]').selectOption('3');
    await page.locator('[name=fatigue]').selectOption('2');
    await page.locator('[name=notes]').fill(note);
  }
  if (note) {
    await page.getByTestId('save-set').evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  } else {
    await page.getByTestId('save-set').click();
  }
  await expect(page.getByTestId('workout-progress')).toContainText('1/');
}

test('shows an honest activity empty state', async ({ page }) => {
  await page.goto('/analytics/');
  await expect(page.getByTestId('no-workout-history')).toBeVisible();
  await expect(page.getByTestId('weekly-workout-chart')).toHaveCount(0);
});

test('resumes a saved set and renders actual activity without transferring the set note', async ({ page }) => {
  const note = 'LOCAL-ONLY-TEST-NOTE-267';
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url(), request.postData() ?? ''));

  await openWorkout(page);
  const firstExercise = (await page.getByTestId('active-exercise').textContent())?.trim() ?? '';
  await confirmSet(page, note);
  await page.reload();
  await expect(page.getByTestId('workout-progress')).toContainText('1/');
  await page.getByTestId('finish-workout').click();
  await expect(page.getByTestId('workout-completed')).toBeVisible();
  await page.goto('/analytics/');
  await expect(page.getByTestId('completed-workout-count')).toHaveText('1');
  await expect(page.getByTestId('weekly-workout-chart')).toBeVisible();
  const record = page.getByTestId('history-item');
  await record.locator('summary').click();
  const details = page.getByTestId('history-item-details');
  await expect(details).toContainText(firstExercise);
  await expect(details).toContainText('9 次');
  await expect(details).toContainText('RIR 3');
  await expect(details).toContainText('疲劳 2/5');
  await expect(details).toContainText(note);

  await createGuestPlan(page);
  await page.goto('/analytics/');
  await page.getByTestId('history-item').locator('summary').click();
  await expect(page.getByTestId('history-item-details')).toContainText(firstExercise);
  await expect(page.getByTestId('history-item-details')).toContainText('计划版本 1');
  await expect(page.getByTestId('history-item-details')).toContainText(note);
  expect(requests.some((part) => part.includes(note))).toBe(false);
});

test('pain stops a session, persists the pause, and keeps the completed set in history', async ({ page }) => {
  await openWorkout(page);
  await confirmSet(page);
  await page.getByTestId('report-pain').click();
  await page.getByTestId('stop-for-pain').click();
  await expect(page.getByTestId('workout-pain-paused')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('workout-pain-paused')).toBeVisible();
  await expect(page.getByTestId('start-workout')).toHaveCount(0);
  await page.goto('/analytics/');
  await expect(page.getByTestId('completed-workout-count')).toHaveText('0');
  const record = page.getByTestId('history-item');
  await expect(record).toContainText('因疼痛停止');
  await record.locator('summary').click();
  await expect(page.getByTestId('history-item-details')).toContainText('9 次');
});

test('retains uncommitted input after a storage failure and saves it on retry', async ({ page }) => {
  await openWorkout(page);
  const weight = page.getByTestId('set-weight');
  if (await weight.isVisible()) await weight.fill('8.5');
  await page.getByTestId('set-reps').fill('9');
  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = () => {
      IDBObjectStore.prototype.put = originalPut;
      throw new DOMException('Simulated storage quota failure', 'QuotaExceededError');
    };
  });
  await page.getByTestId('save-set').click();
  await expect(page.getByText('本机存储暂不可用。当前输入仍在此页，可重试。')).toBeVisible();
  await expect(page.getByTestId('set-reps')).toHaveValue('9');
  await expect(page.getByTestId('workout-progress')).toContainText('0/');
  await page.getByTestId('save-set').click();
  await expect(page.getByTestId('workout-progress')).toContainText('1/');
});

test('a failed pain stop still pauses workouts after reload', async ({ page }) => {
  await openWorkout(page);
  await confirmSet(page);
  await expect(page.getByTestId('workout-progress')).toContainText('1/');
  await page.evaluate(() => {
    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = () => {
      IDBObjectStore.prototype.put = originalPut;
      throw new DOMException('Simulated storage quota failure', 'QuotaExceededError');
    };
  });
  await page.getByTestId('report-pain').click();
  await page.getByTestId('stop-for-pain').click();
  await expect(page.getByTestId('stop-for-pain')).toContainText('重试保存停止记录');
  await page.reload();
  await expect(page.getByTestId('workout-pain-paused')).toBeVisible();
  await page.goto('/plan/');
  await expect(page.getByRole('heading', { name: '训练建议已暂停' })).toBeVisible();
  await expect(page.getByTestId('start-selected-day')).toHaveCount(0);
});

test('a workout with no logged sets can end without a pain pause', async ({ page }) => {
  await openWorkout(page);
  await page.getByTestId('finish-workout').click();
  await expect(page.getByTestId('start-workout')).toBeVisible();
  await expect(page.getByTestId('workout-pain-paused')).toHaveCount(0);
  await page.goto('/analytics/');
  await expect(page.getByTestId('history-item')).toContainText('提前结束');
  await expect(page.getByTestId('completed-workout-count')).toHaveText('0');
});

test('a pain stop in another tab invalidates a previously screened plan preview', async ({ page, context }) => {
  await openWorkout(page);
  const preview = await context.newPage();
  await previewGuestPlan(preview);
  await page.getByTestId('report-pain').click();
  await page.getByTestId('stop-for-pain').click();
  await expect(page.getByTestId('workout-pain-paused')).toBeVisible();
  await preview.getByRole('button', { name: '重新载入数据' }).click();
  await expect(preview.getByRole('alert').filter({ hasText: '训练安全状态已更新' })).toBeVisible();
  await expect(preview.getByTestId('activate-plan')).toHaveCount(0);
  await preview.getByRole('button', { name: '重新确认' }).click();
  await expect(preview.getByTestId('screening-clear')).toHaveAttribute('aria-pressed', 'false');
});

test('uses a verified alternative and keeps its identity after reloading the draft', async ({ page }) => {
  await openWorkout(page);
  const options = page.getByTestId('substitution-options');
  const skip = page.getByRole('button', { name: '跳过本组' });
  for (let index = 0; index < 12 && !(await options.isVisible()) && await skip.isVisible(); index += 1) {
    const progress = page.getByTestId('workout-progress');
    const before = await progress.innerText();
    await skip.click();
    await expect(progress).not.toHaveText(before);
  }
  await expect(options).toBeVisible();
  const original = await page.getByTestId('active-exercise').innerText();
  await options.locator('summary').click();
  const choice = page.getByTestId('workout-substitute').first();
  const replacement = await choice.innerText();
  expect(replacement).not.toBe(original);
  await choice.click();
  await expect(page.getByTestId('active-exercise')).toHaveText(replacement);
  await page.reload();
  await expect(page.getByTestId('active-exercise')).toHaveText(replacement);
});

test('concurrent tabs cannot overwrite or duplicate the same set', async ({ page, context }) => {
  await openWorkout(page);
  const other = await context.newPage();
  await other.goto('/workout/');
  await expect(other.getByTestId('active-exercise')).toBeVisible();

  await Promise.all([page, other].map(async (tab, index) => {
    const weight = tab.getByTestId('set-weight');
    if (await weight.isVisible()) await weight.fill('8.5');
    await tab.getByTestId('set-reps').fill(String(9 + index));
  }));
  await Promise.all([page, other].map((tab) => tab.getByTestId('save-set').click()));
  await expect.poll(async () => {
    const progress = await Promise.all([page, other].map((tab) => tab.getByTestId('workout-progress').innerText()));
    return progress.some((label) => label.includes('1/'));
  }).toBe(true);
  await page.reload();
  await expect(page.getByTestId('workout-progress')).toContainText('1/');
});

test('pre-fills previous weight and reps on subsequent sets so confirming needs no retyping', async ({ page }) => {
  await openWorkout(page);
  const weight = page.getByTestId('set-weight');
  if (await weight.isVisible()) await weight.fill('20');
  await page.getByTestId('set-reps').fill('10');
  await page.getByTestId('save-set').click();
  await expect(page.getByTestId('workout-progress')).toContainText('1/');

  if (await weight.isVisible()) await expect(weight).toHaveValue('20');
  await expect(page.getByTestId('set-reps')).toHaveValue('10');
  await page.getByTestId('save-set').click();
  await expect(page.getByTestId('workout-progress')).toContainText('2/');
});

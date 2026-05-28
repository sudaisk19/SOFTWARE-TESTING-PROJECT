import { test, expect } from '@playwright/test';
import { setAllureLabels, attachErrorDetails } from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { TimePage } from '../pages/TimePage.js';

test.describe.serial('Time & Attendance', () => {
  test.beforeAll(async ({}, workerInfo) => {
    console.log(`[beforeAll] ${workerInfo.project.name} worker ${workerInfo.workerIndex}`);
  });

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Time',
      feature: 'Time & Attendance',
      severity: 'normal',
      module: 'Time',
      tcId: testInfo.title.match(/TC\d+/)?.[0] || 'TC',
    });
    testInfo.annotations.push({
      type: 'TC-ID',
      description: testInfo.title.match(/TC\d+/)?.[0] || '',
    });
    if (!page.url().includes('orangehrmlive.com')) {
      await page.goto('/web/index.php/dashboard/index', { waitUntil: 'domcontentloaded' });
    }
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureAfterEach(page, testInfo);
    await attachErrorDetails(testInfo);
    console.log(`[${testInfo.status?.toUpperCase()}] ${testInfo.title} — ${testInfo.duration}ms`);
  });

  test.afterAll(async ({}, workerInfo) => {
    console.log(`[afterAll] worker ${workerInfo.workerIndex} complete`);
  });

  test('TC023 — submit current period timesheet saves successfully', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC023' });
    const timePage = new TimePage(page);
    await timePage.submitCurrentTimesheet();
  });

  test('TC024 — punch in records attendance entry', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'critical', tcId: 'TC024' });
    const timePage = new TimePage(page);
    await timePage.punchIn();
  });

  test('TC025 — punch out after punch in records duration', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'critical', tcId: 'TC025' });
    const timePage = new TimePage(page);
    await timePage.punchOut();
    await timePage.assertPunchRecordExists();
  });
});

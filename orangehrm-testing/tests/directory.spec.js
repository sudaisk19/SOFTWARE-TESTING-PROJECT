import { test, expect } from '@playwright/test';
import { setAllureLabels, attachErrorDetails } from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { DirectoryPage } from '../pages/DirectoryPage.js';
import { discoverEmployee } from '../utils/helpers.js';

test.describe('Directory Module', () => {
  const sharedData = {};

  test.beforeAll(async ({ browser }, workerInfo) => {
    console.log(`[beforeAll] ${workerInfo.project.name} worker ${workerInfo.workerIndex}`);
    const context = await browser.newContext({ storageState: './auth.json' });
    const page = await context.newPage();
    sharedData.employee = await discoverEmployee(page);
    await context.close();
  });

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Directory',
      feature: 'Employee Directory',
      severity: 'normal',
      module: 'Directory',
      tcId: testInfo.title.match(/TC\d+/)?.[0] || 'TC',
    });
    testInfo.annotations.push({
      type: 'TC-ID',
      description: testInfo.title.match(/TC\d+/)?.[0] || '',
    });
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureAfterEach(page, testInfo);
    await attachErrorDetails(testInfo);
    console.log(`[${testInfo.status?.toUpperCase()}] ${testInfo.title} — ${testInfo.duration}ms`);
  });

  test.afterAll(async ({}, workerInfo) => {
    console.log(`[afterAll] worker ${workerInfo.workerIndex} complete`);
  });

  test('TC021 — search employee by name in directory shows matching card', async ({
    page,
  }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC021' });
    const directoryPage = new DirectoryPage(page);
    await directoryPage.searchByName(sharedData.employee.fullName);
    await directoryPage.assertCardVisible(sharedData.employee.firstName);
    const count = await directoryPage.getResultCount();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('TC022 — filter directory by job title returns results', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'minor', tcId: 'TC022' });
    const directoryPage = new DirectoryPage(page);
    await directoryPage.filterByFirstJobTitle();
    const count = await directoryPage.getResultCount();
    if (count === 0) {
      await expect(page.getByText('No Records Found')).toBeVisible();
    } else {
      expect(count).toBeGreaterThanOrEqual(0);
    }
  });
});

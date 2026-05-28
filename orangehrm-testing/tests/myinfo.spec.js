import { test, expect } from '@playwright/test';
import { setAllureLabels, attachErrorDetails } from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { MyInfoPage } from '../pages/MyInfoPage.js';
import { getTimestamp, setInput } from '../utils/helpers.js';

test.describe('My Info Module', () => {
  test.beforeAll(async ({}, workerInfo) => {
    console.log(`[beforeAll] ${workerInfo.project.name} worker ${workerInfo.workerIndex}`);
  });

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'My Info',
      feature: 'Self Service',
      severity: 'normal',
      module: 'MyInfo',
      tcId: testInfo.title.match(/TC\d+/)?.[0] || 'TC',
    });
    testInfo.annotations.push({
      type: 'TC-ID',
      description: testInfo.title.match(/TC\d+/)?.[0] || '',
    });
    await page.goto('/web/index.php/pim/viewMyDetails', { waitUntil: 'domcontentloaded' });
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureAfterEach(page, testInfo);
    await attachErrorDetails(testInfo);
    console.log(`[${testInfo.status?.toUpperCase()}] ${testInfo.title} — ${testInfo.duration}ms`);
  });

  test.afterAll(async ({}, workerInfo) => {
    console.log(`[afterAll] worker ${workerInfo.workerIndex} complete`);
  });

  test('TC018 — update personal info nickname field saves successfully', async ({
    page,
  }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC018' });
    const myInfo = new MyInfoPage(page);
    await myInfo.updateNickname(`AutoNick${getTimestamp()}`);
  });

  test('TC019 — add emergency contact with name, relationship, phone saves successfully', async ({
    page,
  }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC019' });
    const ts = getTimestamp();
    const myInfo = new MyInfoPage(page);
    await myInfo.addEmergencyContact({
      name: `AutoContact${ts}`,
      relationship: 'Friend',
      homeTelephone: '03001234567',
    });
    await expect(page.getByText(`AutoContact${ts}`)).toBeVisible();
  });

  test('TC020 — update contact details street and city saves successfully', async ({
    page,
  }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC020' });
    const ts = getTimestamp();
    const myInfo = new MyInfoPage(page);
    await myInfo.updateContactDetails({
      street1: `Auto Street ${ts}`,
      city: 'Karachi',
    });
  });
});

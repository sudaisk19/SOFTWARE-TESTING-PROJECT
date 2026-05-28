import { test, expect } from '@playwright/test';
import { setAllureLabels, attachErrorDetails } from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { LoginPage } from '../pages/LoginPage.js';

test.describe('Login Module', () => {
  test.beforeAll(async ({}, workerInfo) => {
    console.log(`[beforeAll] ${workerInfo.project.name} worker ${workerInfo.workerIndex}`);
  });

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Login',
      feature: 'Authentication',
      severity: 'critical',
      module: 'Login',
      tcId: testInfo.title.match(/TC\d+/)?.[0] || 'TC',
    });
    await page.goto('/web/index.php/auth/login', { waitUntil: 'domcontentloaded' });
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureAfterEach(page, testInfo);
    await attachErrorDetails(testInfo);
    console.log(`[${testInfo.status?.toUpperCase()}] ${testInfo.title} — ${testInfo.duration}ms`);
  });

  test.afterAll(async ({}, workerInfo) => {
    console.log(`[afterAll] worker ${workerInfo.workerIndex} complete`);
  });

  test('TC001 — valid admin login redirects to dashboard', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Login',
      feature: 'Authentication',
      story: 'Valid credentials',
      severity: 'critical',
      module: 'Login',
      tcId: 'TC001',
    });
    testInfo.annotations.push({ type: 'TC-ID', description: 'TC001' });

    const loginPage = new LoginPage(page);
    await loginPage.login('Admin', 'admin123');
    await loginPage.assertDashboardLoaded();
    await expect(page.locator('.oxd-topbar-header')).toBeVisible();
  });

  test('TC002 — invalid credentials shows error alert', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Login',
      feature: 'Authentication',
      story: 'Invalid password',
      severity: 'critical',
      module: 'Login',
      tcId: 'TC002',
    });
    testInfo.annotations.push({ type: 'TC-ID', description: 'TC002' });

    const loginPage = new LoginPage(page);
    await loginPage.login('Admin', 'WrongPass999');
    await loginPage.assertInvalidCredentialsError();
    await expect(page).toHaveURL(/auth\/login/);
  });

  test('TC003 — empty form submission shows two required field errors', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Login',
      feature: 'Authentication',
      story: 'Empty fields',
      severity: 'normal',
      module: 'Login',
      tcId: 'TC003',
    });
    testInfo.annotations.push({ type: 'TC-ID', description: 'TC003' });

    const loginPage = new LoginPage(page);
    await page.getByRole('button', { name: 'Login' }).click();
    await loginPage.assertRequiredErrors();
  });
});

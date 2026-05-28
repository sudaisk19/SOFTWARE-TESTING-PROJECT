import { test, expect } from '@playwright/test';
import { setAllureLabels, attachErrorDetails } from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { AdminPage } from '../pages/AdminPage.js';
import { discoverEmployee, getTimestamp } from '../utils/helpers.js';
import users from '../fixtures/users.json' assert { type: 'json' };

test.describe.serial('Admin / User Management Module', () => {
  const sharedData = {};

  test.beforeAll(async ({ browser }, workerInfo) => {
    console.log(`[beforeAll] ${workerInfo.project.name} worker ${workerInfo.workerIndex}`);
    const context = await browser.newContext({ storageState: './auth.json' });
    const page = await context.newPage();
    sharedData.employee = await discoverEmployee(page, { withoutSystemUser: true });
    await context.close();
  });

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Admin',
      feature: 'User Management',
      severity: 'normal',
      module: 'Admin',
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

  test('TC012 — add system user with ESS role saves successfully', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'critical', tcId: 'TC012' });
    const adminPage = new AdminPage(page);
    const username = `${users.newUser.username}_${getTimestamp()}`;
    await adminPage.addUser({
      employeeName: sharedData.employee.fullName,
      username,
      password: users.newUser.password,
      role: users.newUser.role,
      status: users.newUser.status,
    });
    await adminPage.assertUserInList(username);
    sharedData.createdUsername = username;
  });

  test('TC013 — edit system user role to Admin saves successfully', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC013' });
    const adminPage = new AdminPage(page);
    await adminPage.editUserRole(sharedData.createdUsername, users.editTarget.newRole);
    await adminPage.assertUserInList(sharedData.createdUsername);
    await expect(
      page.locator('.oxd-table-body .oxd-table-card').first()
    ).toContainText(/Admin/i);
  });

  test('TC014 — delete system user removes from user list', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC014' });
    const adminPage = new AdminPage(page);
    await adminPage.deleteUser(sharedData.createdUsername);
    await adminPage.assertUserNotInList(sharedData.createdUsername);
  });
});

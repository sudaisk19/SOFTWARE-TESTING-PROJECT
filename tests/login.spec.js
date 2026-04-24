const { test, expect } = require('@playwright/test');
const LoginPage = require('../pages/LoginPage');
const users = require('../fixtures/users.json');

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login Module', () => {
  test('TC001 - Valid admin login [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'suite', description: 'Login' });
    test.info().annotations.push({ type: 'type', description: 'Positive' });

    const loginPage = new LoginPage(page);

    await test.step('Open login page', async () => {
      await loginPage.goto();
    });
    await test.step('Submit valid admin credentials', async () => {
      await loginPage.login(users.validAdmin.username, users.validAdmin.password);
      await page.waitForURL(/dashboard/);
      await page.waitForLoadState('networkidle');
    });
    await test.step('Verify dashboard is loaded', async () => {
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(loginPage.dashboardHeading).toBeVisible();
      await expect(page.locator('.oxd-userdropdown-name')).toBeVisible();
    });
  });

  for (const creds of users.invalidCredentials) {
    test(`TC002 - Login blocked for invalid credentials [Negative] (${creds.username}/${creds.password})`, async ({ page }) => {
      test.info().annotations.push({ type: 'type', description: 'Negative' });

      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(creds.username, creds.password);
      await expect(loginPage.errorAlert).toContainText('Invalid credentials');
      await expect(page).not.toHaveURL(/\/dashboard/);
    });
  }

  test('TC003 - Login form blocks submission when both fields are empty [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.submitEmpty();
    const required = page.getByText('Required', { exact: true });
    await expect(required.first()).toBeVisible();
    expect(await required.count()).toBeGreaterThanOrEqual(2);
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});

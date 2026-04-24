const { chromium } = require('@playwright/test');
const path = require('path');
const users = require('../fixtures/users.json');

/**
 * Global setup that runs exactly once before any test. It performs an
 * interactive login as Admin and saves the authenticated storage state to
 * disk so every spec file can reuse the session without re-authenticating.
 */
module.exports = async () => {
  const baseURL = 'https://opensource-demo.orangehrmlive.com';
  const storagePath = path.resolve(__dirname, '..', 'auth.json');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${baseURL}/web/index.php/auth/login`);
  await page.waitForLoadState('networkidle');

  await page.getByPlaceholder('Username').fill(users.validAdmin.username);
  await page.getByPlaceholder('Password').fill(users.validAdmin.password);
  await page.getByRole('button', { name: 'Login' }).click();

  await page.waitForURL(/\/dashboard/, { timeout: 30000 });
  await page.waitForLoadState('networkidle');

  await context.storageState({ path: storagePath });
  await browser.close();
};

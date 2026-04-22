const { expect } = require('@playwright/test');

const users = require('../fixtures/users.json');

/**
 * Navigate to the base URL login page and sign in as the default admin user.
 * Waits for the dashboard URL to confirm the session is established.
 * @param {import('@playwright/test').Page} page
 */
async function loginAsAdmin(page) {
  await page.goto('/web/index.php/auth/login');
  await page.waitForLoadState('networkidle');
  await page.getByPlaceholder('Username').fill(users.validAdmin.username);
  await page.getByPlaceholder('Password').fill(users.validAdmin.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  await page.waitForLoadState('networkidle');
}

/**
 * Return a short unique timestamp string (YYYYMMDD_HHMMSS) useful for
 * generating unique usernames, employee IDs, etc. across test runs.
 * @returns {string}
 */
function getTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    now.getFullYear().toString() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    '_' +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
}

/**
 * Wait for a locator to be visible, then click it. Abstracts the common
 * "scroll into view, wait, click" pattern used throughout the suite.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} locator
 */
async function waitAndClick(page, locator) {
  await locator.waitFor({ state: 'visible', timeout: 15000 });
  await locator.scrollIntoViewIfNeeded();
  await locator.click();
}

/**
 * Wait for the OrangeHRM toast notification to appear and return its text.
 * Returns an empty string if the toast never appears within the timeout.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string>}
 */
async function waitForToast(page) {
  const toast = page.locator('.oxd-toast, .oxd-toast-container .oxd-text').first();
  try {
    await toast.waitFor({ state: 'visible', timeout: 10000 });
    const text = (await toast.innerText()).trim();
    return text;
  } catch (_) {
    return '';
  }
}

module.exports = {
  loginAsAdmin,
  getTimestamp,
  waitAndClick,
  waitForToast,
};

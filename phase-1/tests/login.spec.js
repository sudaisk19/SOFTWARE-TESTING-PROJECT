const { test, expect } = require('@playwright/test');
const users = require('../fixtures/users.json');

test.describe('Login', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/web/index.php/auth/login');
    await page.waitForLoadState('networkidle');
  });

  /** Verifies an admin user can authenticate with valid credentials and reach the dashboard. */
  test('TC001 - Valid admin login', async ({ page }) => {
    await page.getByPlaceholder('Username').fill(users.validAdmin.username);
    await page.getByPlaceholder('Password').fill(users.validAdmin.password);
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForURL(/\/dashboard/, { timeout: 20000 });
    await page.waitForLoadState('networkidle');

    expect(page.url()).toContain('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  /** Ensures an incorrect username produces the Invalid credentials error. */
  test('TC002 - Login with invalid username', async ({ page }) => {
    await page.getByPlaceholder('Username').fill(users.invalidUsername.username);
    await page.getByPlaceholder('Password').fill(users.invalidUsername.password);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Invalid credentials')).toBeVisible();
  });

  /** Ensures an incorrect password produces the Invalid credentials error. */
  test('TC003 - Login with invalid password', async ({ page }) => {
    await page.getByPlaceholder('Username').fill(users.invalidPassword.username);
    await page.getByPlaceholder('Password').fill(users.invalidPassword.password);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Invalid credentials')).toBeVisible();
  });

  /** Verifies an empty username triggers the Required field validation. */
  test('TC004 - Login with empty username field', async ({ page }) => {
    await page.getByPlaceholder('Username').fill(users.emptyUsername.username);
    await page.getByPlaceholder('Password').fill(users.emptyUsername.password);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Required').first()).toBeVisible();
  });

  /** Verifies an empty password triggers the Required field validation. */
  test('TC005 - Login with empty password field', async ({ page }) => {
    await page.getByPlaceholder('Username').fill(users.emptyPassword.username);
    await page.getByPlaceholder('Password').fill(users.emptyPassword.password);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Required').first()).toBeVisible();
  });

  /** Verifies both fields empty produces at least two Required validation messages. */
  test('TC006 - Login with both fields empty', async ({ page }) => {
    await page.getByRole('button', { name: 'Login' }).click();

    const requiredMessages = page.getByText('Required');
    await expect(requiredMessages.first()).toBeVisible();
    const count = await requiredMessages.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });
});

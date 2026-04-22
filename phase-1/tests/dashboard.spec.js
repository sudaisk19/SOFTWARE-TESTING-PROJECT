const { test, expect } = require('@playwright/test');
const { loginAsAdmin } = require('../utils/helpers');

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  /** Confirms the dashboard URL loads and the Dashboard heading is displayed. */
  test('TC007 - Dashboard loads successfully after login', async ({ page }) => {
    expect(page.url()).toContain('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  /** Verifies all primary sidebar navigation menu items are visible. */
  test('TC008 - All main navigation menu items are visible', async ({ page }) => {
    const sidebar = page.getByRole('navigation', { name: 'Sidepanel' });
    const menuItems = [
      'Admin',
      'PIM',
      'Leave',
      'Time',
      'Recruitment',
      'My Info',
      'Performance',
      'Directory',
    ];

    for (const item of menuItems) {
      await expect(sidebar.getByRole('link', { name: item })).toBeVisible();
    }
  });

  /** Verifies the authenticated user's profile name is shown and the dropdown exposes a Logout action. */
  test('TC009 - User profile is displayed in the top-right header', async ({ page }) => {
    const userDropdown = page.locator('.oxd-userdropdown-name');
    await expect(userDropdown).toBeVisible();
    const name = (await userDropdown.innerText()).trim();
    expect(name.length).toBeGreaterThan(0);

    await page.locator('.oxd-userdropdown-tab').click();
    await expect(page.getByText('Logout', { exact: true })).toBeVisible();
  });
});

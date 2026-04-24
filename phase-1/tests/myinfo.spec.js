const { test, expect } = require('@playwright/test');
const {
  loginAsAdmin,
  getTimestamp,
  groupByLabel,
  pickSelect,
  setInput,
} = require('../utils/helpers');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoMyInfoPersonal(page) {
  await page.goto(`${BASE}/web/index.php/pim/viewMyDetails`, { waitUntil: 'domcontentloaded' });
  await page
    .getByRole('heading', { name: 'Personal Details' })
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(800);
}

async function openTab(page, tabName) {
  const tab = page
    .locator('a.orangehrm-tabs-item, a[href*="empNumber"]', { hasText: tabName })
    .first();
  await tab.click();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1200);
}

test.describe('My Info Module', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('TC026 - Edit personal details and verify saved [Positive]', async ({ page }) => {
    await gotoMyInfoPersonal(page);
    await pickSelect(page, groupByLabel(page, 'Nationality').locator('.oxd-select-text').first());
    await pickSelect(page, groupByLabel(page, 'Marital Status').locator('.oxd-select-text').first());
    await page.getByRole('button', { name: 'Save' }).first().click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });

  test('TC027 - Edit contact details and verify saved value [Positive]', async ({ page }) => {
    await gotoMyInfoPersonal(page);
    await openTab(page, 'Contact Details');
    await page
      .getByRole('heading', { name: 'Contact Details' })
      .waitFor({ state: 'visible', timeout: 15000 });

    const phone = `0300${getTimestamp().slice(-6)}`;
    const homeInput = groupByLabel(page, 'Home').locator('input').first();
    await homeInput.waitFor({ state: 'visible', timeout: 15000 });
    await setInput(homeInput, phone);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });

  test('TC028 - Add emergency contact with all fields [Positive]', async ({ page }) => {
    await gotoMyInfoPersonal(page);
    await openTab(page, 'Emergency Contacts');
    await page
      .getByRole('heading', { name: 'Assigned Emergency Contacts' })
      .waitFor({ state: 'visible', timeout: 15000 });

    await page
      .getByRole('button', { name: /^\s*Add\s*$/ })
      .first()
      .click();
    await page.waitForTimeout(1500);

    const uniqueName = `Emerg${getTimestamp().slice(-5)}`;
    await setInput(groupByLabel(page, 'Name').locator('input').first(), uniqueName);
    await setInput(groupByLabel(page, 'Relationship').locator('input').first(), 'Friend');
    await setInput(groupByLabel(page, 'Home Telephone').locator('input').first(), '03009876543');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });
});

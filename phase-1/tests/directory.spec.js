const { test, expect } = require('@playwright/test');
const {
  loginAsAdmin,
  discoverEmployee,
  pickAutocomplete,
  clearInput,
} = require('../utils/helpers');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoDirectory(page) {
  await page.goto(`${BASE}/web/index.php/directory/viewDirectory`, {
    waitUntil: 'domcontentloaded',
  });
  await page
    .getByRole('heading', { name: 'Directory' })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(800);
}

test.describe('Directory Module', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('TC029 - Directory search by name returns matching results [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    await gotoDirectory(page);
    const input = page.getByPlaceholder('Type for hints...').first();
    await input.waitFor({ state: 'visible', timeout: 10000 });
    await pickAutocomplete(page, input, emp.firstName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);

    const cards = page.locator('.orangehrm-directory-card');
    await expect(cards.first()).toBeVisible({ timeout: 15000 });
    await expect(cards.first()).toContainText(new RegExp(emp.firstName, 'i'));
  });

  test('TC030 - Directory search with non-existent name shows empty state [Negative]', async ({
    page,
  }) => {
    await gotoDirectory(page);
    const input = page.getByPlaceholder('Type for hints...').first();
    await input.waitFor({ state: 'visible', timeout: 10000 });
    await clearInput(input);
    await input.pressSequentially('ZZNOTEXIST999XYZ', { delay: 40 });
    await page.waitForTimeout(1800);
    const err = page
      .locator('.oxd-input-field-error-message', { hasText: /Invalid/i })
      .first();
    const noRecords = page.getByText('No Records Found').first();
    await page
      .getByRole('button', { name: 'Search' })
      .click()
      .catch(() => {});
    await page.waitForTimeout(1500);
    const errVisible = await err.isVisible().catch(() => false);
    const noRecordsVisible = await noRecords.isVisible().catch(() => false);
    const cardCount = await page.locator('.orangehrm-directory-card').count();
    expect(errVisible || noRecordsVisible || cardCount === 0).toBeTruthy();
  });
});

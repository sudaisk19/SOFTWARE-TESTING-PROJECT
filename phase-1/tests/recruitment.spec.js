const { test, expect } = require('@playwright/test');
const {
  loginAsAdmin,
  getTimestamp,
  discoverEmployee,
  groupByLabel,
  pickAutocomplete,
  pickSelect,
  setInput,
} = require('../utils/helpers');
const recruitment = require('../fixtures/recruitment.json');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoAddVacancy(page) {
  await page.goto(`${BASE}/web/index.php/recruitment/addJobVacancy`, {
    waitUntil: 'domcontentloaded',
  });
  await page
    .getByRole('heading', { name: /Add Vacancy/i })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(800);
}

async function gotoAddCandidate(page) {
  await page.goto(`${BASE}/web/index.php/recruitment/addCandidate`, {
    waitUntil: 'domcontentloaded',
  });
  await page
    .getByRole('heading', { name: /Add Candidate/i })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(800);
}

async function gotoCandidates(page) {
  await page.goto(`${BASE}/web/index.php/recruitment/viewCandidates`, {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForTimeout(1500);
}

test.describe('Recruitment Module', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('TC022 - Add new job vacancy with all required fields [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    const name = `${recruitment.newVacancy.vacancyName}-${getTimestamp().slice(-6)}`;
    await gotoAddVacancy(page);
    await setInput(groupByLabel(page, 'Vacancy Name').locator('input').first(), name);
    await pickSelect(page, groupByLabel(page, 'Job Title').locator('.oxd-select-text').first());
    await pickAutocomplete(
      page,
      groupByLabel(page, 'Hiring Manager').locator('input').first(),
      emp.firstName
    );
    await setInput(
      groupByLabel(page, 'Number of Positions').locator('input').first(),
      recruitment.newVacancy.positions
    );
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 20000 });
  });

  test('TC023 - Add vacancy form rejects missing required fields [Negative]', async ({ page }) => {
    await gotoAddVacancy(page);
    await page.getByRole('button', { name: 'Save' }).click();
    const err = page.locator('.oxd-input-field-error-message');
    await expect(err.first()).toBeVisible({ timeout: 10000 });
    expect(await err.count()).toBeGreaterThanOrEqual(2);
    await expect(err.first()).toHaveText('Required');
  });

  test('TC024 - Add candidate to a vacancy with full details [Positive]', async ({ page }) => {
    const suffix = getTimestamp().slice(-6);
    await gotoAddCandidate(page);
    const firstName = `${recruitment.newCandidate.firstName}${suffix}`;
    await page.getByPlaceholder('First Name').fill(firstName);
    await page.getByPlaceholder('Last Name').fill(recruitment.newCandidate.lastName);
    await setInput(groupByLabel(page, 'Email').locator('input').first(), `cand${suffix}@autotest.com`);
    await pickSelect(page, groupByLabel(page, 'Vacancy').locator('.oxd-select-text').first());
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 20000 });
  });

  test('TC025 - Update candidate application stage to Shortlisted [Positive]', async ({ page }) => {
    const suffix = getTimestamp().slice(-6);
    const firstName = `SL${suffix}`;
    const lastName = 'Shortlist';
    await gotoAddCandidate(page);
    await page.getByPlaceholder('First Name').fill(firstName);
    await page.getByPlaceholder('Last Name').fill(lastName);
    await setInput(groupByLabel(page, 'Email').locator('input').first(), `sl${suffix}@autotest.com`);
    await pickSelect(page, groupByLabel(page, 'Vacancy').locator('.oxd-select-text').first());
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 20000 });
    await page.waitForTimeout(1800);

    const shortlistBtn = page.getByRole('button', { name: /^Shortlist$/ });
    if (await shortlistBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await shortlistBtn.click();
      await page.waitForTimeout(800);
      const saveBtn = page.getByRole('button', { name: 'Save' });
      if (await saveBtn.isVisible({ timeout: 2000 }).catch(() => false)) await saveBtn.click();
      await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
    } else {
      await gotoCandidates(page);
      const row = page
        .locator('.oxd-table-body .oxd-table-card', { hasText: firstName })
        .first();
      await expect(row).toBeVisible({ timeout: 15000 });
      await row.locator('button').last().click();
      await page.waitForLoadState('domcontentloaded');
      const sl = page.getByRole('button', { name: /^Shortlist$/ });
      await sl.waitFor({ state: 'visible', timeout: 10000 });
      await sl.click();
      const save = page.getByRole('button', { name: 'Save' });
      if (await save.isVisible({ timeout: 2000 }).catch(() => false)) await save.click();
      await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
    }
  });
});

const { test, expect } = require('@playwright/test');
const EmployeePage = require('../pages/EmployeePage');
const employees = require('../fixtures/employees.json');
const { getTimestamp } = require('../utils/helpers');

test.describe('PIM / Employee Module', () => {
  let uniqueEmpId;
  test.beforeEach(async ({ page }) => {
    uniqueEmpId = `AT${getTimestamp().slice(-6)}`;
    const ep = new EmployeePage(page);
    await ep.goto();
  });

  test('TC004 - Add new employee with all required fields [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ep = new EmployeePage(page);

    await test.step('Submit the Add Employee form with valid data', async () => {
      await ep.addEmployee({
        firstName: employees.newEmployee.firstName,
        lastName: employees.newEmployee.lastName,
        employeeId: uniqueEmpId,
      });
    });
    await test.step('Assert success toast', async () => {
      await expect(ep.toast).toContainText(/Successfully Saved|Success/i);
    });
  });

  test('TC005 - Add employee form rejects empty required fields [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const ep = new EmployeePage(page);
    await ep.addEmployeeEmptyRequired();
    await expect(ep.errorMessages.first()).toBeVisible();
    expect(await ep.errorMessages.count()).toBeGreaterThanOrEqual(2);
    await expect(ep.errorMessages.first()).toHaveText('Required');
  });

  test('TC006 - Add employee rejected on duplicate Employee ID [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const ep = new EmployeePage(page);
    await ep.addEmployee({
      firstName: 'Dup',
      lastName: `Test${getTimestamp().slice(-4)}`,
      employeeId: employees.duplicateId,
    });
    await expect(page.getByText('Employee Id already exists')).toBeVisible();
  });

  test('TC007 - Employee search by valid name returns results [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ep = new EmployeePage(page);
    await ep.searchByName(employees.validSearch);
    const count = await ep.resultRows.count();
    expect(count).toBeGreaterThanOrEqual(1);
    await expect(ep.resultRows.first()).toContainText(/Paul/i);
  });

  test('TC008 - Employee search with non-existent name returns no records [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const ep = new EmployeePage(page);
    await ep.searchById('ZZNOEXIST');
    await expect(page.getByText('No Records Found').first()).toBeVisible();
  });

  test('TC009 - Edit employee job title and verify saved [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ep = new EmployeePage(page);
    await ep.searchByName('Paul');
    const count = await ep.resultRows.count();
    expect(count).toBeGreaterThan(0);
    await ep.openFirstResult();
    await ep.jobTab.click();
    await page.waitForLoadState('networkidle');

    const jobTitleSelect = page
      .locator('.oxd-input-group', { hasText: 'Job Title' })
      .locator('.oxd-select-text')
      .first();
    await jobTitleSelect.click();
    const options = page.locator('[role="option"]');
    const optCount = await options.count();
    for (let i = 0; i < optCount; i += 1) {
      const txt = (await options.nth(i).innerText()).trim();
      if (txt && !txt.includes('Select')) {
        await options.nth(i).click();
        break;
      }
    }
    await page.getByRole('button', { name: 'Save' }).first().click();
    await expect(ep.toast).toContainText(/Successfully (Saved|Updated)/i);
  });

  test('TC010 - Delete employee and verify removed from system [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ep = new EmployeePage(page);

    const seedId = `DEL${getTimestamp().slice(-5)}`;
    await ep.addEmployee({
      firstName: 'DelTest',
      lastName: 'DelCase',
      employeeId: seedId,
    });
    await expect(ep.toast).toContainText(/Successfully/i);

    await ep.searchById(seedId);
    await expect(ep.resultRows).toHaveCount(1);
    await ep.deleteFirstSearchResult();

    await ep.searchById(seedId);
    await expect(page.getByText('No Records Found').first()).toBeVisible();
  });
});

import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';
import { setInput, waitForToast, clearAndFill } from '../utils/helpers.js';

export class EmployeePage extends BasePage {
  async navigateToPIM() {
    await this.navigate('/web/index.php/pim/viewEmployeeList');
    await this.waitForSpinner();
  }

  async findEmployeeViaApi(firstName, employeeId) {
    if (!this.page.url().includes('orangehrmlive.com')) {
      await this.navigate('/web/index.php/dashboard/index');
    }
    const match = await this.page.evaluate(
      async ({ base, firstName, employeeId }) => {
        const resp = await fetch(
          `${base}/web/index.php/api/v2/pim/employees?limit=200&offset=0&nameOrId=${encodeURIComponent(firstName)}`,
          { headers: { Accept: 'application/json' } }
        );
        if (!resp.ok) return null;
        const data = ((await resp.json()).data) || [];
        return (
          data.find(
            (e) =>
              e.firstName === firstName &&
              String(e.employeeId ?? e.employee?.employeeId ?? '') === String(employeeId)
          ) ?? null
        );
      },
      { base: this.baseUrl, firstName, employeeId }
    );
    return match;
  }

  async addEmployee({ firstName, lastName, employeeId }) {
    await this.navigate('/web/index.php/pim/addEmployee');
    await clearAndFill(this.page, this.page.locator('input[name="firstName"]'), firstName);
    await clearAndFill(this.page, this.page.locator('input[name="lastName"]'), lastName);
    const idField = this.page.locator('input').filter({ has: this.page.locator('..') });
    const empIdInput = this.page
      .locator('.oxd-input-group')
      .filter({ hasText: 'Employee Id' })
      .locator('input')
      .first();
    if (await empIdInput.isVisible().catch(() => false)) {
      await clearAndFill(this.page, empIdInput, employeeId);
    }
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Save' })]);
    await waitForToast(this.page, /Successfully (Saved|Updated)/i);
  }

  async searchEmployee(nameQuery, employeeId) {
    await this.navigateToPIM();
    const searchReady = await this.page
      .getByRole('button', { name: 'Search' })
      .isVisible({ timeout: 8000 })
      .catch(() => false);
    if (!searchReady) return 0;

    const filterToggle = this.page.locator('.oxd-table-filter').first();
    if (await filterToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
      await filterToggle.click();
    }

    const hintInput = this.page.getByPlaceholder(/Type for hints/i).first();
    const empIdInput = this.page
      .locator('.oxd-input-group')
      .filter({ hasText: /^Employee Id$/i })
      .locator('input')
      .first();

    await expect
      .poll(
        async () =>
          (await hintInput.isVisible().catch(() => false)) ||
          (await empIdInput.isVisible().catch(() => false)),
        { timeout: 15000 }
      )
      .toBe(true);

    if (employeeId && (await empIdInput.isVisible().catch(() => false))) {
      await clearAndFill(this.page, empIdInput, String(employeeId));
    }
    if (await hintInput.isVisible().catch(() => false)) {
      const first = String(nameQuery).split(' ')[0];
      await hintInput.click();
      await hintInput.fill(first);
      await this.page.keyboard.press('ArrowDown');
      await this.page.keyboard.press('Enter');
    }

    await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
    await this.waitForSpinner();
    return this.page.locator('.oxd-table-body .oxd-table-card').count();
  }

  async getFirstResultName() {
    const row = this.page.locator('.oxd-table-body .oxd-table-card').first();
    return (await row.innerText()).trim();
  }

  async editEmployeeFirstName(currentName, newFirstName, employeeId, empNumber) {
    const first = String(currentName).split(' ')[0];
    await this.navigateToPIM();
    const searchReady = await this.page
      .getByRole('button', { name: 'Search' })
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    if (searchReady) {
      await this.searchEmployee(currentName, employeeId);
      const row = this.page.locator('.oxd-table-body .oxd-table-card').filter({ hasText: first });
      if ((await row.count()) > 0) {
        await row.first().locator('.bi-pencil-fill, .oxd-table-cell-action .bi-pencil-fill').first().click();
        await this.page.waitForURL(/editEmployee/, { timeout: 15000 });
        await clearAndFill(this.page, this.page.locator('input[name="firstName"]'), newFirstName);
        await this.resilientClick([() => this.page.getByRole('button', { name: 'Save' })]);
        await waitForToast(this.page, /Successfully (Saved|Updated)/i);
        return;
      }
    }

    if (empNumber) {
      await this.navigate(`/web/index.php/pim/viewPersonalDetails/empNumber/${empNumber}`);
      await this.waitForSpinner();
      const firstInput = this.page.locator('input[name="firstName"]');
      await firstInput.waitFor({ state: 'visible', timeout: 15000 });
      await clearAndFill(this.page, firstInput, newFirstName);
      const saveBtn = this.page
        .locator('.orangehrm-card-container, .orangehrm-employee-form')
        .getByRole('button', { name: 'Save' })
        .first();
      await saveBtn.scrollIntoViewIfNeeded();
      await saveBtn.click();
      await waitForToast(this.page, /Successfully (Saved|Updated)/i);
      return;
    }

    throw new Error(`editEmployeeFirstName: could not locate employee "${currentName}"`);
  }

  async deleteEmployeeViaApi(empNumber) {
    const result = await this.page.evaluate(
      async ({ base, empNumber }) => {
        const resp = await fetch(`${base}/web/index.php/api/v2/pim/employees`, {
          method: 'DELETE',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: [Number(empNumber)] }),
        });
        return { ok: resp.ok, status: resp.status };
      },
      { base: this.baseUrl, empNumber }
    );
    if (!result.ok) {
      throw new Error(`deleteEmployeeViaApi failed (${result.status})`);
    }
  }

  async deleteEmployee(name, employeeId) {
    const first = String(name).split(' ')[0];
    await this.navigateToPIM();
    const searchReady = await this.page
      .getByRole('button', { name: 'Search' })
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    if (searchReady) {
      const count = await this.searchEmployee(name, employeeId);
      if (count > 0) {
        const row = this.page.locator('.oxd-table-body .oxd-table-card').first();
        await row.locator('.oxd-table-cell-action .bi-trash, i.bi-trash').first().click();
        await this.confirmDialog();
        await waitForToast(this.page, /Successfully Deleted/i);
        return;
      }
    }

    const match = await this.findEmployeeViaApi(first, employeeId);
    if (!match?.empNumber) {
      throw new Error(`deleteEmployee: employee not found for "${name}"`);
    }
    await this.deleteEmployeeViaApi(match.empNumber);
  }

  async assertEmployeeInList(name, employeeId) {
    const firstName = String(name).split(' ')[0];
    const match = await this.findEmployeeViaApi(firstName, employeeId);
    if (match) return;

    const count = await this.searchEmployee(name, employeeId);
    if (count >= 1) {
      await expect(
        this.page.locator('.oxd-table-body .oxd-table-card').filter({ hasText: firstName }).first()
      ).toBeVisible({ timeout: 15000 });
      return;
    }

    expect(await this.findEmployeeViaApi(firstName, employeeId)).toBeTruthy();
  }

  async assertEmployeeFirstName(empNumber, expectedFirstName, employeeId, searchFirstName) {
    let num = empNumber;
    if (!num && employeeId) {
      const match = await this.findEmployeeViaApi(
        searchFirstName ?? expectedFirstName,
        employeeId
      );
      num = match?.empNumber ? String(match.empNumber) : null;
    }
    expect(num, 'employee empNumber required for assertion').toBeTruthy();
    await this.navigate(`/web/index.php/pim/viewPersonalDetails/empNumber/${num}`);
    await this.waitForSpinner();
    await expect(this.page.locator('input[name="firstName"]')).toHaveValue(expectedFirstName, {
      timeout: 15000,
    });
  }

  async assertEmployeeNotInList(name, employeeId) {
    const first = String(name).split(' ')[0];
    const match = await this.findEmployeeViaApi(first, employeeId);
    expect(match).toBeFalsy();
  }
}

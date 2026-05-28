import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';
import { pickAutocomplete, pickSelect, setInput, waitForToast } from '../utils/helpers.js';

export class AdminPage extends BasePage {
  async navigateToUserList() {
    await this.navigate('/web/index.php/admin/viewSystemUsers');
    await this.waitForSpinner();
  }

  async addUser({ employeeName, username, password, role, status }) {
    await this.navigate('/web/index.php/admin/saveSystemUser');
    await pickSelect(this.page, 'User Role', role);
    await pickSelect(this.page, 'Status', status);
    await pickAutocomplete(this.page, 'Employee Name', employeeName);
    await setInput(this.page, 'Username', username);
    await setInput(this.page, 'Password', password);
    await setInput(this.page, 'Confirm Password', password);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Save' })]);
    await waitForToast(this.page, /Successfully (Saved|Updated)/i);
  }

  async searchUser(username) {
    await this.navigateToUserList();
    const filterToggle = this.page.locator('.oxd-table-filter').first();
    if (await filterToggle.isVisible({ timeout: 3000 }).catch(() => false)) {
      await filterToggle.click();
    }
    const resetBtn = this.page.getByRole('button', { name: 'Reset' });
    if (await resetBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await resetBtn.click();
      await this.waitForSpinner();
    }
    await setInput(this.page, 'Username', username);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
    await this.waitForSpinner();
    await expect
      .poll(
        async () => {
          const noRecords = await this.page
            .locator('.oxd-table-body')
            .getByText('No Records Found')
            .isVisible()
            .catch(() => false);
          if (noRecords) return true;
          const cards = this.page.locator('.oxd-table-body .oxd-table-card');
          const count = await cards.count();
          if (count === 0) return true;
          const text = await cards.first().innerText().catch(() => '');
          return text.includes(username);
        },
        { timeout: 15000 }
      )
      .toBe(true);
  }

  async editUserRole(username, newRole) {
    await this.searchUser(username);
    const row = this.page.locator('.oxd-table-body .oxd-table-card').first();
    await row.locator('.bi-pencil-fill, .oxd-table-cell-action i').first().click();
    await pickSelect(this.page, 'User Role', newRole);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Save' })]);
    await waitForToast(this.page, /Successfully (Saved|Updated)/i);
  }

  async deleteUser(username) {
    await this.searchUser(username);
    const row = this.page.locator('.oxd-table-body .oxd-table-card').first();
    const rowTrash = row.locator('.oxd-table-cell-action .bi-trash, .bi-trash').first();
    if (await rowTrash.isVisible({ timeout: 3000 }).catch(() => false)) {
      await rowTrash.click();
    } else {
      await row.locator('.oxd-table-card-cell-checkbox input[type="checkbox"]').click();
      await this.page.locator('.oxd-table-header .bi-trash').first().click();
    }
    await this.confirmDialog();
    await waitForToast(this.page, /Successfully Deleted|Deleted/i);
  }

  async assertUserInList(username) {
    await this.searchUser(username);
    await expect(this.page.locator('.oxd-table-body .oxd-table-card').first()).toContainText(
      username
    );
  }

  async assertUserNotInList(username) {
    await expect
      .poll(
        async () => {
          await this.navigateToUserList();
          const filterToggle = this.page.locator('.oxd-table-filter').first();
          if (await filterToggle.isVisible({ timeout: 2000 }).catch(() => false)) {
            await filterToggle.click();
          }
          const resetBtn = this.page.getByRole('button', { name: 'Reset' });
          if (await resetBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await resetBtn.click();
            await this.waitForSpinner();
          }
          await setInput(this.page, 'Username', username);
          await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
          await this.waitForSpinner();
          const noRecords = await this.page
            .locator('.oxd-table-body')
            .getByText('No Records Found')
            .isVisible()
            .catch(() => false);
          if (noRecords) return true;
          const cards = this.page.locator('.oxd-table-body .oxd-table-card');
          if ((await cards.count()) === 0) return true;
          const text = await cards.first().innerText().catch(() => '');
          return !text.includes(username);
        },
        { timeout: 20000 }
      )
      .toBe(true);
  }
}

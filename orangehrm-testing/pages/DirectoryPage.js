import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';
import { pickAutocomplete, pickSelect, groupByLabel } from '../utils/helpers.js';

export class DirectoryPage extends BasePage {
  async open() {
    await super.navigate('/web/index.php/directory/viewDirectory');
    await this.waitForSpinner();
  }

  async openFilterPanel() {
    const filterBtn = this.page.locator('.oxd-table-filter, .oxd-switch-button').first();
    const employeeInput = this.page
      .locator('.oxd-input-group')
      .filter({ hasText: 'Employee Name' })
      .locator('input');
    if (!(await employeeInput.isVisible().catch(() => false))) {
      await filterBtn.click();
    }
    await expect(employeeInput).toBeVisible({ timeout: 8000 });
  }

  async searchByName(name) {
    await this.open();
    await this.openFilterPanel();
    await pickAutocomplete(this.page, 'Employee Name', name);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
    await this.waitForSpinner();
  }

  async searchByDepartment(department) {
    await this.open();
    await this.openFilterPanel();
    await pickSelect(this.page, 'Job Title', department);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
    await this.waitForSpinner();
  }

  async filterByFirstJobTitle() {
    await this.open();
    await this.openFilterPanel();
    const jobGroup = groupByLabel(this.page, 'Job Title');
    await jobGroup.locator('.oxd-select-text').click();
    await this.page.keyboard.press('ArrowDown');
    await this.page.keyboard.press('Enter');
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
    await this.waitForSpinner();
  }

  async getResultCount() {
    const cards = this.page.locator(
      '.orangehrm-directory-card, .oxd-grid-item, .oxd-table-body .oxd-table-card'
    );
    return cards.count();
  }

  async assertCardVisible(name) {
    const card = this.page
      .locator('.orangehrm-directory-card, .oxd-grid-item')
      .filter({ hasText: name });
    await expect(card.first()).toBeVisible({ timeout: 15000 });
  }

  async resetFilters() {
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Reset' })]);
    await this.waitForSpinner();
  }
}

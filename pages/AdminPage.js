const { BASE_URL } = require('../utils/helpers');

/** Returns the top-level .oxd-input-group whose label text exactly equals `label`. */
function groupByLabel(page, label) {
  return page
    .locator('.oxd-input-group')
    .filter({ has: page.getByText(label, { exact: true }) });
}

class AdminPage {
  constructor(page) {
    this.page = page;
    this.usersUrl = `${BASE_URL}/web/index.php/admin/viewSystemUsers`;
    this.addUserUrl = `${BASE_URL}/web/index.php/admin/saveSystemUser`;

    this.addBtn = page.getByRole('button', { name: /^\s*Add\s*$/ });
    this.saveBtn = page.getByRole('button', { name: 'Save' });
    this.searchBtn = page.getByRole('button', { name: 'Search' });
    this.resetBtn = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.oxd-toast');

    this.userRoleSelect = groupByLabel(page, 'User Role').locator('.oxd-select-text');
    this.statusSelect = groupByLabel(page, 'Status').locator('.oxd-select-text');
    this.employeeNameInput = groupByLabel(page, 'Employee Name')
      .locator('input')
      .first();
    this.usernameFormInput = groupByLabel(page, 'Username').locator('input').first();
    this.passwordInput = groupByLabel(page, 'Password').locator('input').first();
    this.confirmPasswordInput = groupByLabel(page, 'Confirm Password')
      .locator('input')
      .first();

    this.filterUsernameInput = groupByLabel(page, 'Username').locator('input').first();

    this.errorMessages = page.locator('.oxd-input-field-error-message');
    this.alreadyExistsMsg = page.getByText('Already exists');
    this.noRecordsMsg = page.getByText('No Records Found');

    this.resultRows = page.locator('.oxd-table-body .oxd-table-card');
    this.confirmDeleteBtn = page.getByRole('button', { name: /Yes, Delete/i });
  }

  async goto() {
    await this.page.goto(this.usersUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoAdd() {
    await this.page.goto(this.addUserUrl);
    await this.page.waitForLoadState('networkidle');
  }

  /** Selects an option in an .oxd-select dropdown by visible text. */
  async pickSelect(selectLocator, optionText) {
    await selectLocator.click();
    await this.page
      .locator('[role="option"]', { hasText: optionText })
      .first()
      .click();
  }

  async pickEmployee(nameFragment) {
    await this.employeeNameInput.fill(nameFragment);
    await this.page.waitForTimeout(1500);
    const first = this.page
      .locator('.oxd-autocomplete-dropdown [role="option"]')
      .first();
    await first.waitFor({ state: 'visible', timeout: 5000 });
    await first.click();
  }

  async fillAddUserForm(user) {
    await this.gotoAdd();
    await this.pickSelect(this.userRoleSelect, user.role);
    await this.pickEmployee(user.employeeName);
    await this.pickSelect(this.statusSelect, user.status);
    await this.usernameFormInput.fill(user.username);
    await this.passwordInput.fill(user.password);
    await this.confirmPasswordInput.fill(user.confirmPassword);
  }

  async submitSave() {
    await this.saveBtn.click();
    await this.page.waitForLoadState('networkidle');
  }

  async searchByUsername(username) {
    await this.goto();
    await this.filterUsernameInput.fill(username);
    await this.searchBtn.click();
    await this.page.waitForLoadState('networkidle');
  }

  async editFirstResult() {
    await this.resultRows.first().locator('button').nth(1).click();
    await this.page.waitForLoadState('networkidle');
  }

  async deleteFirstSearchResult() {
    const trash = this.resultRows.first().locator('button').first();
    await trash.click();
    await this.confirmDeleteBtn.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = AdminPage;

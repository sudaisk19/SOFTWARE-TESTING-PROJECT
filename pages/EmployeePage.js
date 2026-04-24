const { BASE_URL } = require('../utils/helpers');

class EmployeePage {
  constructor(page) {
    this.page = page;
    this.listUrl = `${BASE_URL}/web/index.php/pim/viewEmployeeList`;
    this.addUrl = `${BASE_URL}/web/index.php/pim/addEmployee`;

    this.pageHeading = page.getByRole('heading', { name: 'Employee Information' });
    this.addEmployeeBtn = page.getByRole('button', { name: /^\s*Add\s*$/ });
    this.searchBtn = page.getByRole('button', { name: 'Search' });
    this.resetBtn = page.getByRole('button', { name: 'Reset' });

    this.searchNameInput = page.locator('.oxd-autocomplete-wrapper input');
    this.noRecordsMsg = page.getByText('No Records Found');
    this.resultRows = page.locator('.oxd-table-body .oxd-table-card');

    this.firstNameInput = page.getByPlaceholder('First Name');
    this.middleNameInput = page.getByPlaceholder('Middle Name');
    this.lastNameInput = page.getByPlaceholder('Last Name');
    this.saveBtn = page.getByRole('button', { name: 'Save' });
    this.errorMessages = page.locator('.oxd-input-field-error-message');
    this.toast = page.locator('.oxd-toast');

    this.confirmDeleteBtn = page.getByRole('button', { name: /Yes, Delete/i });
    this.jobTab = page.getByRole('link', { name: 'Job' });
  }

  async goto() {
    await this.page.goto(this.listUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoAdd() {
    await this.page.goto(this.addUrl);
    await this.page.waitForLoadState('networkidle');
  }

  /** Fills Employee ID on add/edit form (second input group's textbox). */
  async employeeIdInputOnForm() {
    return this.page
      .locator('.oxd-input-group', { hasText: 'Employee Id' })
      .locator('input')
      .first();
  }

  /** Fills the filter "Employee Id" input on the list page. */
  async employeeIdFilterInput() {
    return this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.getByText('Employee Id', { exact: true }) })
      .locator('input')
      .first();
  }

  async addEmployee({ firstName, lastName, employeeId }) {
    await this.gotoAdd();
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    if (employeeId) {
      const idInput = await this.employeeIdInputOnForm();
      await idInput.fill('');
      await idInput.fill(employeeId);
    }
    await this.saveBtn.click();
  }

  async addEmployeeEmptyRequired() {
    await this.gotoAdd();
    await this.firstNameInput.fill('');
    await this.lastNameInput.fill('');
    await this.saveBtn.click();
  }

  async searchByName(name) {
    await this.goto();
    await this.searchNameInput.fill(name);
    await this.page.waitForTimeout(1500);
    const firstOption = this.page.locator('.oxd-autocomplete-dropdown [role="option"]').first();
    if (await firstOption.isVisible().catch(() => false)) {
      await firstOption.click();
    }
    await this.searchBtn.click();
    await this.page.waitForLoadState('networkidle');
  }

  async searchById(id) {
    await this.goto();
    const idInput = await this.employeeIdFilterInput();
    await idInput.fill(id);
    await this.searchBtn.click();
    await this.page.waitForLoadState('networkidle');
  }

  async openFirstResult() {
    await this.resultRows.first().locator('.oxd-table-cell a').first().click();
    await this.page.waitForLoadState('networkidle');
  }

  async deleteFirstSearchResult() {
    const trash = this.resultRows.first().locator('button').first();
    await trash.click();
    await this.confirmDeleteBtn.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = EmployeePage;

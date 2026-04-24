const { BASE_URL } = require('../utils/helpers');

function groupByLabel(page, label) {
  return page
    .locator('.oxd-input-group')
    .filter({ has: page.getByText(label, { exact: true }) });
}

class RecruitmentPage {
  constructor(page) {
    this.page = page;
    this.vacanciesUrl = `${BASE_URL}/web/index.php/recruitment/viewJobVacancy`;
    this.addVacancyUrl = `${BASE_URL}/web/index.php/recruitment/addJobVacancy`;
    this.candidatesUrl = `${BASE_URL}/web/index.php/recruitment/viewCandidates`;
    this.addCandidateUrl = `${BASE_URL}/web/index.php/recruitment/addCandidate`;

    this.addBtn = page.getByRole('button', { name: /^\s*Add\s*$/ });
    this.saveBtn = page.getByRole('button', { name: 'Save' });
    this.searchBtn = page.getByRole('button', { name: 'Search' });
    this.toast = page.locator('.oxd-toast');
    this.errorMessages = page.locator('.oxd-input-field-error-message');

    this.vacancyNameInput = groupByLabel(page, 'Vacancy Name').locator('input').first();
    this.jobTitleSelect = groupByLabel(page, 'Job Title').locator('.oxd-select-text');
    this.descriptionInput = groupByLabel(page, 'Description').locator('textarea').first();
    this.hiringManagerInput = groupByLabel(page, 'Hiring Manager').locator('input').first();
    this.positionsInput = groupByLabel(page, 'Number of Positions').locator('input').first();

    this.firstNameInput = page.getByPlaceholder('First Name');
    this.lastNameInput = page.getByPlaceholder('Last Name');
    this.emailInput = groupByLabel(page, 'Email').locator('input').first();
    this.candidateVacancySelect = groupByLabel(page, 'Vacancy').locator('.oxd-select-text').first();

    this.resultRows = page.locator('.oxd-table-body .oxd-table-card');
  }

  async gotoVacancies() {
    await this.page.goto(this.vacanciesUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoAddVacancy() {
    await this.page.goto(this.addVacancyUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoCandidates() {
    await this.page.goto(this.candidatesUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoAddCandidate() {
    await this.page.goto(this.addCandidateUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async pickSelect(selectLocator, optionText) {
    await selectLocator.click();
    await this.page
      .locator('[role="option"]', { hasText: optionText })
      .first()
      .click();
  }

  async pickFirstAutocomplete(input, query) {
    await input.fill(query);
    await this.page.waitForTimeout(1500);
    const first = this.page
      .locator('.oxd-autocomplete-dropdown [role="option"]')
      .first();
    await first.waitFor({ state: 'visible', timeout: 5000 });
    await first.click();
  }

  async fillVacancy({ vacancyName, jobTitle, positions, hiringManagerSearch }) {
    await this.vacancyNameInput.fill(vacancyName);
    await this.pickSelect(this.jobTitleSelect, jobTitle);
    await this.pickFirstAutocomplete(this.hiringManagerInput, hiringManagerSearch);
    if (positions) await this.positionsInput.fill(positions);
  }

  async fillCandidate({ firstName, lastName, email }) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.emailInput.fill(email);
  }

  async openVacancyByName(name) {
    await this.gotoVacancies();
    await this.page.locator('.oxd-table-body').getByText(name, { exact: false }).first().click();
    await this.page.waitForLoadState('networkidle');
  }

  async openCandidateByName(fullName) {
    await this.gotoCandidates();
    const row = this.page
      .locator('.oxd-table-body .oxd-table-card', { hasText: fullName })
      .first();
    await row.locator('button').last().click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Shortlists the currently open candidate profile by clicking the Shortlist action button. */
  async shortlistCandidate() {
    const shortlistBtn = this.page.getByRole('button', { name: 'Shortlist' });
    await shortlistBtn.waitFor({ state: 'visible', timeout: 10000 });
    await shortlistBtn.click();
    await this.saveBtn.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = RecruitmentPage;

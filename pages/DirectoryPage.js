const { BASE_URL } = require('../utils/helpers');

class DirectoryPage {
  constructor(page) {
    this.page = page;
    this.url = `${BASE_URL}/web/index.php/directory/viewDirectory`;

    this.searchBtn = page.getByRole('button', { name: 'Search' });
    this.resetBtn = page.getByRole('button', { name: 'Reset' });
    this.filterToggle = page
      .locator('.orangehrm-header-container button, header button')
      .first();

    this.employeeNameInput = page.locator('.oxd-autocomplete-wrapper input').first();
    this.cards = page.locator('.orangehrm-directory-card');
    this.recordCount = page.locator('.orangehrm-horizontal-padding', { hasText: /Records Found/ }).first();
    this.noRecordsMsg = page.getByText('No Records Found');
  }

  async goto() {
    await this.page.goto(this.url);
    await this.page.waitForLoadState('networkidle');
  }

  async ensureFilterOpen() {
    const visible = await this.employeeNameInput.isVisible().catch(() => false);
    if (!visible) {
      await this.filterToggle.click();
      await this.page.waitForTimeout(300);
    }
  }

  async searchByName(name, { withSuggestion }) {
    await this.goto();
    await this.ensureFilterOpen();
    await this.employeeNameInput.fill(name);
    if (withSuggestion) {
      await this.page.waitForTimeout(1500);
      const first = this.page
        .locator('.oxd-autocomplete-dropdown [role="option"]')
        .first();
      if (await first.isVisible().catch(() => false)) {
        await first.click();
      }
    }
    await this.searchBtn.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = DirectoryPage;

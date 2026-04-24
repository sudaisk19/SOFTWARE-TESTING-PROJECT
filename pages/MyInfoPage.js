const { BASE_URL } = require('../utils/helpers');

function groupByLabel(page, label) {
  return page
    .locator('.oxd-input-group')
    .filter({ has: page.getByText(label, { exact: true }) });
}

class MyInfoPage {
  constructor(page) {
    this.page = page;
    this.myDetailsUrl = `${BASE_URL}/web/index.php/pim/viewMyDetails`;

    this.personalTab = page.getByRole('link', { name: 'Personal Details' });
    this.contactTab = page.getByRole('link', { name: 'Contact Details' });
    this.emergencyTab = page.getByRole('link', { name: 'Emergency Contacts' });

    this.toast = page.locator('.oxd-toast');
    this.saveBtn = page.getByRole('button', { name: 'Save' });
    this.addBtn = page.getByRole('button', { name: /^\s*Add\s*$/ });

    this.nationalitySelect = groupByLabel(page, 'Nationality').locator('.oxd-select-text');
    this.maritalStatusSelect = groupByLabel(page, 'Marital Status').locator('.oxd-select-text');
    this.personalSaveBtn = page.getByRole('button', { name: 'Save' }).first();

    this.homeTelInput = groupByLabel(page, 'Home').locator('input').first();

    this.nameInput = groupByLabel(page, 'Name').locator('input').first();
    this.relationshipInput = groupByLabel(page, 'Relationship').locator('input').first();
    this.emergencyHomeTelInput = groupByLabel(page, 'Home Telephone').locator('input').first();
    this.emergencyTable = page.locator('.oxd-table-body');
  }

  async gotoPersonal() {
    await this.page.goto(this.myDetailsUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoContact() {
    await this.gotoPersonal();
    await this.contactTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async gotoEmergency() {
    await this.gotoPersonal();
    await this.emergencyTab.click();
    await this.page.waitForLoadState('networkidle');
  }

  async pickSelect(selectLocator, optionText) {
    await selectLocator.click();
    const exact = this.page.locator('[role="option"]', { hasText: optionText }).first();
    if (await exact.isVisible().catch(() => false)) {
      await exact.click();
      return optionText;
    }
    const options = this.page.locator('[role="option"]');
    const count = await options.count();
    for (let i = 0; i < count; i += 1) {
      const txt = (await options.nth(i).innerText()).trim();
      if (txt && !txt.includes('Select')) {
        await options.nth(i).click();
        return txt;
      }
    }
    throw new Error('No selectable options found in dropdown.');
  }

  async pickSelectAny(selectLocator) {
    return this.pickSelect(selectLocator, '__none__');
  }

  async saveCurrentSection() {
    await this.personalSaveBtn.click();
    await this.page.waitForLoadState('networkidle');
  }

  async fillEmergencyContact({ name, relationship, homeTelephone }) {
    await this.nameInput.fill(name);
    await this.relationshipInput.fill(relationship);
    await this.emergencyHomeTelInput.fill(homeTelephone);
    await this.saveBtn.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = MyInfoPage;

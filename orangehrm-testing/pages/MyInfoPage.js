import { BasePage } from './BasePage.js';
import { setInput, clearAndFill } from '../utils/helpers.js';

export class MyInfoPage extends BasePage {
  async openSection(sectionName) {
    await this.navigate('/web/index.php/pim/viewMyDetails');
    await this.page
      .locator('.orangehrm-vertical-padding, .oxd-layout-context')
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
    const link = this.page.locator('a').filter({ hasText: new RegExp(sectionName, 'i') });
    await link.first().waitFor({ state: 'visible', timeout: 15000 });
    await link.first().click();
    await this.waitForSpinner();
  }

  async navigateToPersonalDetails() {
    await this.openSection('Personal Details');
    const nicknameGroup = this.page.locator('.oxd-input-group').filter({ hasText: 'Nickname' });
    const nicknameInput = nicknameGroup.locator('input').first();
    if (await nicknameGroup.count()) {
      await nicknameGroup.scrollIntoViewIfNeeded();
      await nicknameInput.waitFor({ state: 'visible', timeout: 15000 });
      return;
    }
    const middleName = this.page.locator('input[name="middleName"]');
    await middleName.scrollIntoViewIfNeeded();
    await middleName.waitFor({ state: 'visible', timeout: 15000 });
  }

  async updateNickname(nickname) {
    await this.navigateToPersonalDetails();
    const nicknameInput = this.page
      .locator('.oxd-input-group')
      .filter({ hasText: 'Nickname' })
      .locator('input')
      .first();
    if (await nicknameInput.isVisible().catch(() => false)) {
      await setInput(this.page, 'Nickname', nickname);
    } else {
      await clearAndFill(this.page, this.page.locator('input[name="middleName"]'), nickname);
    }
    await this.resilientClick([
      () => this.page.getByRole('button', { name: 'Save' }).first(),
    ]);
    await this.assertSuccessToast();
  }

  async navigateToEmergencyContacts() {
    await this.openSection('Emergency Contacts');
    await this.page
      .getByRole('button', { name: /^Add$/i })
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
  }

  async addEmergencyContact({ name, relationship, homeTelephone }) {
    await this.openSection('Emergency Contacts');
    const addBtn = this.page.getByRole('button', { name: /Add/i }).first();
    await addBtn.waitFor({ state: 'visible', timeout: 15000 });
    await addBtn.click();
    await setInput(this.page, 'Name', name);
    await setInput(this.page, 'Relationship', relationship);
    await setInput(this.page, 'Home Telephone', homeTelephone);
    await this.resilientClick([
      () => this.page.locator('form').getByRole('button', { name: 'Save' }),
      () => this.page.getByRole('button', { name: 'Save' }).last(),
    ]);
    await this.assertSuccessToast();
  }

  async navigateToContactDetails() {
    await this.openSection('Contact Details');
    await this.page
      .locator('.oxd-input-group')
      .filter({ hasText: 'Street 1' })
      .locator('input')
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
  }

  async updateContactDetails({ street1, city, country }) {
    await this.navigateToContactDetails();
    await clearAndFill(
      this.page,
      this.page.locator('.oxd-input-group').filter({ hasText: 'Street 1' }).locator('input').first(),
      street1
    );
    await setInput(this.page, 'City', city);
    if (country) {
      const { pickSelect } = await import('../utils/helpers.js');
      await pickSelect(this.page, 'Country', country);
    }
    await this.resilientClick([
      () => this.page.getByRole('button', { name: 'Save' }).first(),
    ]);
    await this.assertSuccessToast();
  }
}

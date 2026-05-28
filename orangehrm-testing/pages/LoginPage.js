import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  async login(username, password) {
    await this.navigate('/web/index.php/auth/login');
    await this.page.getByPlaceholder('Username').fill(username);
    await this.page.getByPlaceholder('Password').fill(password);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Login' })]);
  }

  async assertDashboardLoaded() {
    await expect(this.page).toHaveURL(/dashboard/);
    await expect(this.page.getByRole('heading').first()).toBeVisible();
  }

  async assertInvalidCredentialsError() {
    await expect(this.page.getByRole('alert')).toContainText(/Invalid credentials/i);
  }

  async assertRequiredErrors() {
    const errors = this.page.locator('.oxd-input-field-error-message');
    await expect(errors).toHaveCount(2);
    await expect(errors.nth(0)).toContainText('Required');
    await expect(errors.nth(1)).toContainText('Required');
  }
}

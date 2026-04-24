const { BASE_URL } = require('../utils/helpers');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.url = `${BASE_URL}/web/index.php/auth/login`;
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorAlert = page.locator('.oxd-alert-content-text');
    this.requiredError = page.locator('.oxd-input-field-error-message');
    this.dashboardHeading = page.getByRole('heading', { name: 'Dashboard', level: 6 });
  }

  async goto() {
    await this.page.goto(this.url);
    await this.page.waitForLoadState('networkidle');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async submitEmpty() {
    await this.loginButton.click();
  }
}

module.exports = LoginPage;

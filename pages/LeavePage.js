const { BASE_URL } = require('../utils/helpers');

class LeavePage {
  constructor(page) {
    this.page = page;
    this.applyUrl = `${BASE_URL}/web/index.php/leave/applyLeave`;
    this.myLeaveUrl = `${BASE_URL}/web/index.php/leave/viewMyLeaveList`;
    this.leaveListUrl = `${BASE_URL}/web/index.php/leave/viewLeaveList`;
    this.entitlementsUrl = `${BASE_URL}/web/index.php/leave/viewLeaveEntitlements`;
    this.addEntitlementUrl = `${BASE_URL}/web/index.php/leave/addLeaveEntitlement`;

    this.leaveTypeSelect = page
      .locator('.oxd-input-group', { hasText: 'Leave Type' })
      .locator('.oxd-select-text')
      .first();
    this.fromDateInput = page
      .locator('.oxd-input-group', { hasText: 'From Date' })
      .locator('input')
      .first();
    this.toDateInput = page
      .locator('.oxd-input-group', { hasText: 'To Date' })
      .locator('input')
      .first();
    this.commentInput = page.locator('textarea');
    this.applyBtn = page.getByRole('button', { name: 'Apply' });
    this.saveBtn = page.getByRole('button', { name: 'Save' });

    this.errorMessages = page.locator('.oxd-input-field-error-message');
    this.dateRangeError = page.getByText('To date should be after from date');

    this.toast = page.locator('.oxd-toast');
    this.rows = page.locator('.oxd-table-body .oxd-table-card');

    this.entitlementHeading = page.getByRole('heading', { name: 'Leave Entitlements' });
    this.noRecordsMsg = page.getByText('No Records Found');

    this.employeeNameInput = page
      .locator('.oxd-input-group', { hasText: 'Employee Name' })
      .locator('input')
      .first();
    this.entitlementDaysInput = page
      .locator('.oxd-input-group', { hasText: 'Leave Entitlement' })
      .locator('input')
      .first();
  }

  async gotoApply() {
    await this.page.goto(this.applyUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoMyLeave() {
    await this.page.goto(this.myLeaveUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoAddEntitlement() {
    await this.page.goto(this.addEntitlementUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoEntitlements() {
    await this.page.goto(this.entitlementsUrl);
    await this.page.waitForLoadState('networkidle');
  }

  /** Selects a Leave Type by label, falling back to the first non-placeholder option. */
  async selectLeaveType(typeName) {
    await this.leaveTypeSelect.click();
    const option = this.page.locator('[role="option"]', { hasText: typeName }).first();
    if (await option.isVisible().catch(() => false)) {
      await option.click();
      return;
    }
    const options = this.page.locator('[role="option"]');
    const count = await options.count();
    for (let i = 0; i < count; i += 1) {
      const txt = (await options.nth(i).innerText()).trim();
      if (txt && !txt.includes('Select')) {
        await options.nth(i).click();
        return;
      }
    }
    throw new Error('No non-placeholder leave types are available to this account.');
  }

  async applyLeave({ type, fromDate, toDate, comment }) {
    if (type) await this.selectLeaveType(type);
    if (fromDate) {
      await this.fromDateInput.fill('');
      await this.fromDateInput.fill(fromDate);
      await this.fromDateInput.press('Enter');
    }
    if (toDate) {
      await this.toDateInput.fill('');
      await this.toDateInput.fill(toDate);
      await this.toDateInput.press('Enter');
    }
    if (comment) {
      await this.commentInput.fill(comment);
    }
    await this.applyBtn.click();
  }

  /** Picks the first pending leave row and triggers Cancel via its Actions cell. */
  async cancelFirstPendingLeave() {
    await this.gotoMyLeave();
    const firstActionSelect = this.page
      .locator('.oxd-table-body .oxd-table-card')
      .first()
      .locator('.oxd-select-text')
      .first();
    await firstActionSelect.click();
    const cancel = this.page.locator('[role="option"]', { hasText: 'Cancel' }).first();
    await cancel.click();
    await this.page.waitForLoadState('networkidle');
  }

  async firstRowStatus() {
    const row = this.rows.first();
    await row.waitFor({ state: 'visible' });
    return (await row.innerText()).trim();
  }

  async addEntitlement({ leaveType, employee, days }) {
    await this.gotoAddEntitlement();
    await this.employeeNameInput.fill(employee);
    await this.page.waitForTimeout(1500);
    const firstOption = this.page.locator('.oxd-autocomplete-dropdown [role="option"]').first();
    if (await firstOption.isVisible().catch(() => false)) {
      await firstOption.click();
    }
    await this.selectLeaveType(leaveType);
    await this.entitlementDaysInput.fill(days);
    await this.saveBtn.click();
    const confirm = this.page.getByRole('button', { name: /^Confirm$/ });
    if (await confirm.isVisible().catch(() => false)) {
      await confirm.click();
    }
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = LeavePage;

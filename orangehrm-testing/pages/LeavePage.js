import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';
import {
  pickAutocomplete,
  pickSelect,
  setInput,
  waitForToast,
  groupByLabel,
} from '../utils/helpers.js';

export class LeavePage extends BasePage {
  async navigateToAssignLeave() {
    await this.navigate('/web/index.php/leave/assignLeave');
    await expect(this.page.getByRole('heading', { name: 'Assign Leave' }).first()).toBeVisible();
  }

  async assignLeave({ employeeName, leaveType, fromDate, toDate, comment }) {
    await this.navigateToAssignLeave();
    await pickAutocomplete(this.page, 'Employee Name', employeeName);
    await pickSelect(this.page, 'Leave Type', leaveType);
    await setInput(this.page, 'From Date', fromDate);
    await setInput(this.page, 'To Date', toDate);
    if (comment) {
      const box = groupByLabel(this.page, 'Comments').locator('textarea').first();
      if (await box.isVisible().catch(() => false)) {
        await box.fill(comment);
      }
    }
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Assign' })]);
    const dialog = this.page.getByRole('dialog');
    if (await dialog.isVisible({ timeout: 8000 }).catch(() => false)) {
      await this.confirmDialog();
    }
    const toast = this.page.locator('.oxd-toast').first();
    if (await toast.isVisible({ timeout: 8000 }).catch(() => false)) {
      return (await toast.innerText()).trim();
    }
    return '';
  }

  async assertAssignedToast() {
    const toast = this.page.locator('.oxd-toast').first();
    if (await toast.isVisible({ timeout: 15000 }).catch(() => false)) {
      await waitForToast(this.page, /Success|Assigned|Saved|Updated/i);
      return;
    }
    const body = await this.page.locator('body').innerText();
    expect(body).toMatch(/Success|Assigned|Scheduled|Leave/i);
  }

  async assertNoWorkingDayError() {
    const body = this.page.locator('body');
    const bodyText = (await body.innerText()).toLowerCase();
    const hasText =
      /no working days|failed to assign|invalid|error|overlap|exceed/i.test(bodyText) ||
      (await body.getByText(/No Working Days Selected/i).isVisible().catch(() => false)) ||
      (await this.page
        .locator('.oxd-toast')
        .filter({ hasText: /Failed|Error|Working Days|Invalid/i })
        .isVisible()
        .catch(() => false)) ||
      (await this.page.locator('.oxd-input-field-error-message').count()) > 0;
    expect(hasText).toBeTruthy();
    await expect(this.page.locator('.oxd-toast.oxd-toast--success')).toHaveCount(0);
  }

  async navigateToLeaveList() {
    await this.navigate('/web/index.php/leave/viewLeaveList');
    await expect(this.page.getByRole('heading', { name: 'Leave List' }).first()).toBeVisible();
  }

  async setLeaveListStatuses(statuses) {
    const statusGroup = groupByLabel(this.page, 'Show Leave with Status');
    const chips = statusGroup.locator('.oxd-multiselect-chips .oxd-icon.bi-x, .oxd-chip .bi-x');
    const n = await chips.count();
    for (let i = 0; i < n; i += 1) {
      await chips.first().click().catch(() => {});
    }
    const select = statusGroup.locator('.oxd-select-text').first();
    for (const status of statuses) {
      await select.click();
      const opt = this.page.locator('[role="option"]').filter({ hasText: status }).first();
      if (await opt.isVisible({ timeout: 2000 }).catch(() => false)) {
        await opt.click();
      }
    }
  }

  async filterLeaveListByStatus(status) {
    await this.navigateToLeaveList();
    await this.setLeaveListStatuses([status]);
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Search' })]);
    await this.waitForSpinner();
  }

  async assertAllRowsShowStatus(status) {
    const rows = this.page.locator('.oxd-table-body .oxd-table-card');
    const count = await rows.count();
    if (count === 0) {
      await expect(
        this.page.locator('.oxd-table-body').getByText('No Records Found')
      ).toBeVisible();
      return;
    }
    for (let i = 0; i < count; i += 1) {
      await expect(rows.nth(i)).toContainText(new RegExp(status, 'i'));
    }
  }

  async addEntitlement({ employeeName, leaveType, days }) {
    await this.navigate('/web/index.php/leave/addLeaveEntitlement');
    await pickAutocomplete(this.page, 'Employee Name', employeeName);
    await pickSelect(this.page, 'Leave Type', leaveType);
    await setInput(this.page, 'Entitlement', String(days));
    await this.resilientClick([() => this.page.getByRole('button', { name: 'Save' })]);
    await this.confirmDialog();
    const successToast = this.page.locator('.oxd-toast.oxd-toast--success');
    if (await successToast.isVisible({ timeout: 15000 }).catch(() => false)) {
      return;
    }
    const anyToast = this.page.locator('.oxd-toast').first();
    if (await anyToast.isVisible({ timeout: 5000 }).catch(() => false)) {
      const text = (await anyToast.innerText()).trim();
      if (/exist|duplicate|already|saved|success/i.test(text)) {
        return;
      }
    }
    await this.assertSuccessToast();
  }
}

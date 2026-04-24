const { test, expect } = require('@playwright/test');
const LeavePage = require('../pages/LeavePage');
const leaveData = require('../fixtures/leaveData.json');
const { getFutureDate } = require('../utils/helpers');

test.describe('Leave Module', () => {
  test('TC011 - Apply annual leave with valid future dates [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const lp = new LeavePage(page);

    await test.step('Open Apply Leave form', async () => {
      await lp.gotoApply();
    });
    await test.step('Submit future-dated leave request', async () => {
      await lp.applyLeave({
        type: leaveData.validLeave.type,
        fromDate: getFutureDate(7),
        toDate: getFutureDate(8),
        comment: leaveData.validLeave.comment,
      });
    });
    await test.step('Assert outcome — success toast OR Pending Approval on My Leave', async () => {
      const toastVisible = await lp.toast.isVisible().catch(() => false);
      if (toastVisible) {
        await expect(lp.toast).toContainText(/Success/i);
      } else {
        await lp.gotoMyLeave();
        await expect(lp.rows.first()).toContainText(/Pending Approval/i);
      }
    });
  });

  test('TC012 - Leave form rejects end date before start date [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const lp = new LeavePage(page);
    await lp.gotoApply();
    await lp.applyLeave({
      type: leaveData.validLeave.type,
      fromDate: getFutureDate(leaveData.invalidDateRange.fromDateOffsetDays),
      toDate: getFutureDate(leaveData.invalidDateRange.toDateOffsetDays),
    });
    const dateErr = page.getByText(/To date should be after from date/i);
    const anyRequired = page.getByText('Required', { exact: true });
    const combined = await dateErr.isVisible().catch(() => false);
    const anyErr = await anyRequired.first().isVisible().catch(() => false);
    expect(combined || anyErr).toBeTruthy();
    if (combined) await expect(dateErr).toBeVisible();
  });

  test('TC013 - Leave form rejects missing Leave Type [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const lp = new LeavePage(page);
    await lp.gotoApply();
    await lp.fromDateInput.fill(getFutureDate(5));
    await lp.toDateInput.fill(getFutureDate(6));
    await lp.applyBtn.click();
    await expect(lp.errorMessages.first()).toBeVisible();
    await expect(lp.errorMessages.first()).toHaveText('Required');
  });

  test('TC014 - Submitted leave shows Pending Approval status [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const lp = new LeavePage(page);

    await lp.gotoApply();
    await lp.applyLeave({
      type: leaveData.validLeave.type,
      fromDate: getFutureDate(12),
      toDate: getFutureDate(13),
      comment: leaveData.validLeave.comment,
    });

    await lp.gotoMyLeave();
    const count = await lp.rows.count();
    expect(count).toBeGreaterThanOrEqual(1);
    await expect(lp.rows.first()).toContainText(/Pending Approval/i);
  });

  test('TC015 - Cancel a pending leave request [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const lp = new LeavePage(page);

    await lp.gotoApply();
    await lp.applyLeave({
      type: leaveData.validLeave.type,
      fromDate: getFutureDate(20),
      toDate: getFutureDate(20),
      comment: leaveData.validLeave.comment,
    });

    await lp.cancelFirstPendingLeave();
    await expect(lp.rows.first()).toContainText(/Cancelled/i);
  });

  test('TC016 - Add leave entitlement for an employee [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const lp = new LeavePage(page);

    await lp.addEntitlement({
      leaveType: leaveData.entitlement.leaveType,
      employee: leaveData.entitlement.employee,
      days: leaveData.entitlement.days,
    });

    const toastVisible = await lp.toast.isVisible().catch(() => false);
    if (toastVisible) {
      await expect(lp.toast).toContainText(/Success/i);
    } else {
      await lp.gotoEntitlements();
      await expect(lp.entitlementHeading).toBeVisible();
    }
  });
});

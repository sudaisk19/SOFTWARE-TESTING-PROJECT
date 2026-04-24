const { test, expect } = require('@playwright/test');
const TimePage = require('../pages/TimePage');
const timeData = require('../fixtures/timeData.json');
const { getWeekStart } = require('../utils/helpers');

test.describe.serial('Time Module', () => {
  test('TC031 - Create new timesheet for current week [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const tp = new TimePage(page);

    await tp.gotoMyTimesheet();
    await expect(tp.timesheetHeading).toBeVisible();

    const weekStart = getWeekStart();
    await expect(page.getByText(new RegExp(weekStart))).toBeVisible();
    await expect(tp.weekdayHeaders).toContainText(['Mon']);
  });

  test('TC032 - Add project time entry to existing timesheet [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const tp = new TimePage(page);

    await tp.addProjectTimeEntry({
      projectSearch: timeData.timesheet.projectSearch,
      hours: timeData.timesheet.hours,
    });

    const toastVisible = await tp.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(tp.toast).toContainText(/Success/i);

    await tp.gotoMyTimesheet();
    const firstDayCell = page.locator('tbody tr').first().locator('td').nth(2);
    await expect(firstDayCell).toContainText(/8\.?0{0,2}/);
  });

  test('TC033 - Punch In to record attendance start time [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const tp = new TimePage(page);

    await tp.punchIn(timeData.attendance.punchInNote);

    const punchedIn = await tp.punchOutButton.isVisible().catch(() => false);
    const toastVisible = await tp.toast.isVisible().catch(() => false);
    expect(punchedIn || toastVisible).toBeTruthy();
    if (toastVisible) await expect(tp.toast).toContainText(/Success/i);
    if (punchedIn) await expect(tp.punchOutButton).toBeVisible();
  });

  test('TC034 - Punch Out after Punch In completes attendance record [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const tp = new TimePage(page);

    const isOnPunchOut = await tp.punchOutButton.isVisible().catch(() => false);
    if (!isOnPunchOut) {
      await tp.punchIn(timeData.attendance.punchInNote);
    }

    await tp.punchOut(timeData.attendance.punchOutNote);
    const toastVisible = await tp.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(tp.toast).toContainText(/Success/i);

    await tp.gotoAttendanceRecords();
    await expect(page.locator('.oxd-table-body')).toBeVisible();
    await expect(tp.attendanceRows.first()).toContainText(/:/);
  });
});

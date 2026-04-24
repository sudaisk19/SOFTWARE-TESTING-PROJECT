const { BASE_URL } = require('../utils/helpers');

class TimePage {
  constructor(page) {
    this.page = page;
    this.myTimesheetUrl = `${BASE_URL}/web/index.php/time/viewMyTimesheet`;
    this.punchInUrl = `${BASE_URL}/web/index.php/attendance/punchIn`;
    this.punchOutUrl = `${BASE_URL}/web/index.php/attendance/punchOut`;
    this.attendanceRecordsUrl = `${BASE_URL}/web/index.php/attendance/viewAttendanceRecord`;

    this.timesheetHeading = page.getByRole('heading', { name: 'My Timesheet' });
    this.editBtn = page.getByRole('button', { name: 'Edit' });
    this.submitBtn = page.getByRole('button', { name: 'Submit' });
    this.saveBtn = page.getByRole('button', { name: 'Save' });
    this.addRowBtn = page.getByRole('button', { name: 'Add Row' });
    this.toast = page.locator('.oxd-toast');
    this.status = page.getByText(/^Status:/);

    this.weekdayHeaders = page.locator('thead .oxd-table-th-text, thead .oxd-table-header-cell');

    this.projectInput = page.locator('.oxd-autocomplete-wrapper input').first();
    this.activitySelect = page.locator('.oxd-select-text').first();

    this.punchNote = page.getByPlaceholder('Type here');
    this.punchInButton = page.getByRole('button', { name: 'In' });
    this.punchOutButton = page.getByRole('button', { name: 'Out' });

    this.attendanceRows = page.locator('.oxd-table-body .oxd-table-card');
  }

  async gotoMyTimesheet() {
    await this.page.goto(this.myTimesheetUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoPunchIn() {
    await this.page.goto(this.punchInUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoPunchOut() {
    await this.page.goto(this.punchOutUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoAttendanceRecords() {
    await this.page.goto(this.attendanceRecordsUrl);
    await this.page.waitForLoadState('networkidle');
  }

  /** Opens the current week's timesheet for editing; clicks Edit if the week is already saved. */
  async openEditTimesheet() {
    await this.gotoMyTimesheet();
    if (await this.editBtn.isVisible().catch(() => false)) {
      await this.editBtn.click();
      await this.page.waitForLoadState('networkidle');
    }
  }

  /** Fills the first row of the timesheet grid with project/activity and 8 hours on Monday. */
  async addProjectTimeEntry({ projectSearch, hours }) {
    await this.openEditTimesheet();

    await this.projectInput.fill(projectSearch);
    await this.page.waitForTimeout(1500);
    const first = this.page
      .locator('.oxd-autocomplete-dropdown [role="option"]')
      .first();
    if (!(await first.isVisible().catch(() => false))) {
      throw new Error('No project suggestions returned for timesheet entry.');
    }
    await first.click();

    await this.activitySelect.click();
    const options = this.page.locator('[role="option"]');
    const optCount = await options.count();
    for (let i = 0; i < optCount; i += 1) {
      const txt = (await options.nth(i).innerText()).trim();
      if (txt && !txt.includes('Select')) {
        await options.nth(i).click();
        break;
      }
    }

    const hourInputs = this.page.locator('tbody tr input[type="text"], tbody tr input:not([type])');
    await hourInputs.first().fill(hours);
    await this.saveBtn.click();
    await this.page.waitForLoadState('networkidle');
  }

  async punchIn(note) {
    await this.gotoPunchIn();
    if (await this.punchNote.isVisible().catch(() => false)) {
      await this.punchNote.fill(note);
    }
    await this.punchInButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  async punchOut(note) {
    await this.gotoPunchIn();
    if (await this.punchNote.isVisible().catch(() => false)) {
      await this.punchNote.fill(note);
    }
    await this.punchOutButton.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = TimePage;

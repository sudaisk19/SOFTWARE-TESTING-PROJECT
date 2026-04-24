const { test, expect } = require('@playwright/test');
const RecruitmentPage = require('../pages/RecruitmentPage');
const recruitment = require('../fixtures/recruitment.json');
const { getTimestamp } = require('../utils/helpers');

test.describe('Recruitment Module', () => {
  const suffix = getTimestamp().slice(-6);
  const vacancyName = `${recruitment.newVacancy.vacancyName}-${suffix}`;
  const candidateFirst = `${recruitment.newCandidate.firstName}${suffix}`;
  const candidateLast = recruitment.newCandidate.lastName;
  const candidateEmail = `cand${suffix}@autotest.com`;

  test('TC022 - Add new job vacancy with all required fields [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const rp = new RecruitmentPage(page);

    await rp.gotoAddVacancy();
    await rp.fillVacancy({
      vacancyName,
      jobTitle: recruitment.newVacancy.jobTitle,
      positions: recruitment.newVacancy.positions,
      hiringManagerSearch: recruitment.newVacancy.hiringManagerSearch,
    });
    await rp.saveBtn.click();
    await page.waitForLoadState('networkidle');

    const toastVisible = await rp.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(rp.toast).toContainText(/Success/i);

    await rp.gotoVacancies();
    await expect(page.locator('.oxd-table-body').getByText(vacancyName)).toBeVisible();
  });

  test('TC023 - Add vacancy form rejects missing required fields [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const rp = new RecruitmentPage(page);

    await rp.gotoAddVacancy();
    await rp.saveBtn.click();
    await expect(rp.errorMessages.first()).toBeVisible();
    expect(await rp.errorMessages.count()).toBeGreaterThanOrEqual(3);
    await expect(rp.errorMessages.first()).toHaveText('Required');
  });

  test('TC024 - Add candidate to a vacancy with full details [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const rp = new RecruitmentPage(page);

    await rp.gotoAddVacancy();
    await rp.fillVacancy({
      vacancyName,
      jobTitle: recruitment.newVacancy.jobTitle,
      positions: recruitment.newVacancy.positions,
      hiringManagerSearch: recruitment.newVacancy.hiringManagerSearch,
    });
    await rp.saveBtn.click();
    await page.waitForLoadState('networkidle');

    await rp.gotoAddCandidate();
    await rp.fillCandidate({
      firstName: candidateFirst,
      lastName: candidateLast,
      email: candidateEmail,
    });
    await rp.pickSelect(rp.candidateVacancySelect, vacancyName);
    await rp.saveBtn.click();
    await page.waitForLoadState('networkidle');

    const toastVisible = await rp.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(rp.toast).toContainText(/Success/i);

    await rp.gotoCandidates();
    await expect(
      page.locator('.oxd-table-body').getByText(`${candidateFirst} ${candidateLast}`, { exact: false })
    ).toBeVisible();
  });

  test('TC025 - Update candidate application stage to Shortlisted [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const rp = new RecruitmentPage(page);

    const localFirst = `S${getTimestamp().slice(-5)}`;
    const localLast = 'Shortlist';
    const localEmail = `s${getTimestamp().slice(-6)}@autotest.com`;

    await rp.gotoAddVacancy();
    const scopedVacancy = `${recruitment.newVacancy.vacancyName}-SL-${getTimestamp().slice(-5)}`;
    await rp.fillVacancy({
      vacancyName: scopedVacancy,
      jobTitle: recruitment.newVacancy.jobTitle,
      positions: recruitment.newVacancy.positions,
      hiringManagerSearch: recruitment.newVacancy.hiringManagerSearch,
    });
    await rp.saveBtn.click();
    await page.waitForLoadState('networkidle');

    await rp.gotoAddCandidate();
    await rp.fillCandidate({ firstName: localFirst, lastName: localLast, email: localEmail });
    await rp.pickSelect(rp.candidateVacancySelect, scopedVacancy);
    await rp.saveBtn.click();
    await page.waitForLoadState('networkidle');

    await rp.openCandidateByName(`${localFirst} ${localLast}`);
    await rp.shortlistCandidate();

    const toastVisible = await rp.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(rp.toast).toContainText(/Success/i);
    await expect(page.getByText('Shortlisted', { exact: false }).first()).toBeVisible();
  });
});

import { test, expect } from '@playwright/test';
import { setAllureLabels, attachErrorDetails } from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { RecruitmentPage } from '../pages/RecruitmentPage.js';
import { discoverEmployee, getTimestamp } from '../utils/helpers.js';
import recruitment from '../fixtures/recruitment.json' assert { type: 'json' };

test.describe.serial('Recruitment Module', () => {
  const sharedData = {};

  test.beforeAll(async ({ browser }, workerInfo) => {
    console.log(`[beforeAll] ${workerInfo.project.name} worker ${workerInfo.workerIndex}`);
    const context = await browser.newContext({ storageState: './auth.json' });
    const page = await context.newPage();
    sharedData.employee = await discoverEmployee(page);
    await context.close();
  });

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'Recruitment',
      feature: 'Hiring',
      severity: 'normal',
      module: 'Recruitment',
      tcId: testInfo.title.match(/TC\d+/)?.[0] || 'TC',
    });
    testInfo.annotations.push({
      type: 'TC-ID',
      description: testInfo.title.match(/TC\d+/)?.[0] || '',
    });
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureAfterEach(page, testInfo);
    await attachErrorDetails(testInfo);
    console.log(`[${testInfo.status?.toUpperCase()}] ${testInfo.title} — ${testInfo.duration}ms`);
  });

  test.afterAll(async ({}, workerInfo) => {
    console.log(`[afterAll] worker ${workerInfo.workerIndex} complete`);
  });

  test('TC015 — create vacancy with title and hiring manager appears in list', async ({
    page,
  }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC015' });
    const recruitmentPage = new RecruitmentPage(page);
    sharedData.vacancyTitle = `${recruitment.vacancy.titlePrefix}${getTimestamp()}`;
    await recruitmentPage.addVacancy({
      title: sharedData.vacancyTitle,
      hiringManager: sharedData.employee.fullName,
      numPositions: recruitment.vacancy.numPositions,
    });
    await recruitmentPage.assertVacancyInList(sharedData.vacancyTitle);
  });

  test('TC016 — add candidate to vacancy creates application record', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC016' });
    const recruitmentPage = new RecruitmentPage(page);
    const lastName = `TC016${getTimestamp().slice(-4)}`;
    sharedData.candidateId = await recruitmentPage.addCandidate({
      firstName: recruitment.candidate.firstName,
      lastName,
      vacancy: sharedData.vacancyTitle,
      email: `${recruitment.candidate.emailPrefix}.${getTimestamp()}@example.com`,
    });
    sharedData.candidateLastName = lastName;
    sharedData.candidateName = new RegExp(
      `${recruitment.candidate.firstName}.*${lastName}`,
      'i'
    );
  });

  test('TC017 — shortlisting a candidate updates their stage status', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC017' });
    const recruitmentPage = new RecruitmentPage(page);
    await recruitmentPage.shortlistCandidate(sharedData.candidateId);
    await recruitmentPage.assertCandidateStatus(
      sharedData.candidateName,
      'Shortlisted',
      sharedData.candidateId
    );
  });
});

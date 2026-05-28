import { test, expect } from '@playwright/test';
import {
  setAllureLabels,
  attachErrorDetails,
  attachFixtureData,
} from '../utils/allureHelper.js';
import { captureAfterEach } from '../utils/screenshotHelper.js';
import { EmployeePage } from '../pages/EmployeePage.js';
import { getTimestamp } from '../utils/helpers.js';
import employees from '../fixtures/employees.json' assert { type: 'json' };

test.describe.serial('PIM / Employee Module', () => {
  const sharedData = {};

  test.beforeEach(async ({ page }, testInfo) => {
    setAllureLabels(testInfo, {
      suite: 'PIM',
      feature: 'Employee Management',
      severity: 'normal',
      module: 'Employee',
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

  test('TC004 — add new employee with firstName, lastName and employeeId', async ({
    page,
  }, testInfo) => {
    setAllureLabels(testInfo, {
      severity: 'critical',
      tcId: 'TC004',
    });
    const ts = getTimestamp();
    const employeePage = new EmployeePage(page);
    const data = {
      firstName: employees.new.firstName,
      lastName: `${employees.new.lastName}${ts}`.slice(0, 30),
      employeeId: `TC${ts.slice(-8)}`,
    };
    await attachFixtureData(testInfo, data, 'employee-fixture');
    await employeePage.addEmployee(data);
    await expect(page).toHaveURL(/viewPersonalDetails|editEmployee|viewEmployee/i);
    let empNumber = page.url().match(/empNumber\/(\d+)/)?.[1];
    if (!empNumber) {
      await expect
        .poll(
          async () => {
            const match = await employeePage.findEmployeeViaApi(data.firstName, data.employeeId);
            return match?.empNumber ?? null;
          },
          { timeout: 30000 }
        )
        .toBeTruthy();
      const match = await employeePage.findEmployeeViaApi(data.firstName, data.employeeId);
      empNumber = match?.empNumber ? String(match.empNumber) : undefined;
    }
    sharedData.createdEmployee = {
      ...data,
      fullName: `${data.firstName} ${data.lastName}`,
      empNumber,
    };
  });

  test('TC005 — search employee by name returns matching results', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC005' });
    const employeePage = new EmployeePage(page);
    const emp = sharedData.createdEmployee;
    expect(emp, 'TC004 must create sharedData.createdEmployee').toBeTruthy();
    await employeePage.assertEmployeeInList(emp.fullName, emp.employeeId);
  });

  test('TC006 — edit employee first name saves successfully', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC006' });
    const ts = getTimestamp();
    const employeePage = new EmployeePage(page);
    const updated = `${employees.edit.updatedFirstName}${ts}`;
    await employeePage.editEmployeeFirstName(
      sharedData.createdEmployee.fullName,
      updated,
      sharedData.createdEmployee.employeeId,
      sharedData.createdEmployee.empNumber
    );
    await employeePage.assertEmployeeFirstName(
      sharedData.createdEmployee.empNumber,
      updated,
      sharedData.createdEmployee.employeeId,
      sharedData.createdEmployee.firstName
    );
  });

  test('TC007 — delete employee removes record from PIM list', async ({ page }, testInfo) => {
    setAllureLabels(testInfo, { severity: 'normal', tcId: 'TC007' });
    const ts = getTimestamp();
    const employeePage = new EmployeePage(page);
    const temp = {
      firstName: 'TempDel',
      lastName: `Emp${ts}`,
      employeeId: `D${ts.slice(-8)}`,
    };
    await attachFixtureData(testInfo, temp);
    await employeePage.addEmployee(temp);
    await employeePage.deleteEmployee(`${temp.firstName} ${temp.lastName}`, temp.employeeId);
    await employeePage.assertEmployeeNotInList(`${temp.firstName} ${temp.lastName}`, temp.employeeId);
  });
});

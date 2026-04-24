const { expect } = require('@playwright/test');

const BASE_URL = 'https://opensource-demo.orangehrmlive.com';

/** Pads a number to two digits (e.g. 3 -> "03"). */
function pad(n) {
  return String(n).padStart(2, '0');
}

/** Returns the OrangeHRM-native date string (yyyy-dd-mm) for a given Date. */
function formatOrangeDate(d) {
  return `${d.getFullYear()}-${pad(d.getDate())}-${pad(d.getMonth() + 1)}`;
}

/** Logs in as the default Admin user and waits for the dashboard. */
async function loginAsAdmin(page) {
  await page.goto(`${BASE_URL}/web/index.php/auth/login`, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Username').waitFor({ state: 'visible' });
  await page.getByPlaceholder('Username').fill('Admin');
  await page.getByPlaceholder('Password').fill('admin123');
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL(/dashboard/, { timeout: 30000 });
}

/** Returns a unique timestamp suffix like "20260423_143022" for generating test data. */
function getTimestamp() {
  const d = new Date();
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_` +
    `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

/** Returns a date string (yyyy-dd-mm) offset by `daysFromToday` from today. */
function getFutureDate(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return formatOrangeDate(d);
}

/** Alias kept for backwards compatibility with earlier specs. */
function getFormattedDate(daysFromToday = 0) {
  return getFutureDate(daysFromToday);
}

/** Returns yyyy-dd-mm for the Monday of the current week (ISO, Monday-start). */
function getWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatOrangeDate(d);
}

/** Waits for the Playwright click then ensures the click lands once the element is visible/enabled. */
async function waitAndClick(page, locator) {
  await locator.waitFor({ state: 'visible' });
  await locator.click();
}

/** Waits for an OrangeHRM toast message to appear and returns its inner text. */
async function waitForToast(page) {
  const toast = page.locator('.oxd-toast, .oxd-toast-container').first();
  await toast.waitFor({ state: 'visible', timeout: 8000 });
  const text = (await toast.innerText()).trim();
  return text;
}

/**
 * Dynamically discovers an employee on the current demo by calling the PIM API.
 * The public demo is modified constantly by other users so hard-coded names
 * (Paul Collings etc.) don't persist. Call this after logging in to grab a
 * stable employee record we can then use for searches, autocompletes, etc.
 */
async function discoverEmployee(page, searchTerm = 'a') {
  const emp = await page.evaluate(async (q) => {
    const resp = await fetch(
      `/web/index.php/api/v2/pim/employees?limit=10&nameOrId=${encodeURIComponent(q)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!resp.ok) return null;
    const j = await resp.json();
    const d = (j && j.data) || [];
    // Prefer a record whose first name is ascii-only & >=3 chars (reliable autocomplete match)
    const pick = d.find((e) => /^[A-Za-z][A-Za-z ]{2,}$/.test(e.firstName || '')) || d[0];
    if (!pick) return null;
    return {
      id: pick.employeeId,
      firstName: pick.firstName,
      middleName: pick.middleName || '',
      lastName: pick.lastName || '',
      fullName: `${pick.firstName} ${pick.lastName || ''}`.trim(),
    };
  }, searchTerm);
  if (!emp) throw new Error(`discoverEmployee: no employee found for "${searchTerm}"`);
  return emp;
}

module.exports = {
  BASE_URL,
  loginAsAdmin,
  getTimestamp,
  getFutureDate,
  getFormattedDate,
  getWeekStart,
  waitAndClick,
  waitForToast,
  discoverEmployee,
  expect,
};

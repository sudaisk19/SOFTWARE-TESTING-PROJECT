const { expect } = require('@playwright/test');

const BASE_URL = 'https://opensource-demo.orangehrmlive.com';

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

/**
 * Returns a future date (yyyy-dd-mm) that falls on a working day (Mon-Fri).
 * OrangeHRM's Assign Leave endpoint rejects weekend-only ranges with
 * "No Working Days Selected", so tests that assert a Success toast MUST use
 * this helper for any single-day leave offsets.
 */
function getFutureWorkingDate(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
  }
  return formatOrangeDate(d);
}

function getFormattedDate(daysFromToday = 0) {
  return getFutureDate(daysFromToday);
}

/** Returns yyyy-dd-mm for the Monday of the current week. */
function getWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatOrangeDate(d);
}

async function waitAndClick(page, locator) {
  await locator.waitFor({ state: 'visible' });
  await locator.click();
}

async function waitForToast(page) {
  const toast = page.locator('.oxd-toast, .oxd-toast-container').first();
  await toast.waitFor({ state: 'visible', timeout: 8000 });
  const text = (await toast.innerText()).trim();
  return text;
}

/**
 * Scopes `.oxd-input-group` to the one containing the given label text.
 * OrangeHRM wraps every form field in `.oxd-input-group` and labels are the
 * most stable anchor we have — this is significantly more reliable than
 * positional selectors because field order changes between versions.
 */
function groupByLabel(page, label) {
  return page
    .locator('.oxd-input-group')
    .filter({ has: page.getByText(label, { exact: true }) });
}

/**
 * Clears an OrangeHRM text input reliably. A plain `.fill('')` does NOT
 * clear Vue-backed masked inputs (we observed the next `fill()` appending to
 * the previous value). Using the keyboard select-all + delete forces Vue's
 * v-model to observe the change.
 */
async function clearInput(input) {
  await input.click();
  await input.press('ControlOrMeta+a');
  await input.press('Delete');
}

/**
 * Sets a value on an OrangeHRM input, first clearing Vue-tracked state.
 * Use this for date inputs (yyyy-dd-mm), email, phone, any masked input.
 */
async function setInput(input, value) {
  await clearInput(input);
  await input.fill(String(value));
}

/**
 * Types a query into an OrangeHRM autocomplete input ("Type for hints...")
 * and clicks the best-matching suggestion. Uses keyboard ArrowDown+Enter as
 * the primary selection mechanism because the dropdown is re-rendered on
 * every keystroke which can cause stale click targets when we try to click
 * an option element by reference.
 */
async function pickAutocomplete(page, input, query, { timeout = 15000 } = {}) {
  await input.click();
  await clearInput(input);
  await input.pressSequentially(String(query), { delay: 120 });
  // OrangeHRM renders the autocomplete list either inline under the input or
  // inside an `.oxd-autocomplete-dropdown`. Scope via role=option on the whole
  // page with text matching to be resilient to either placement.
  const deadline = Date.now() + timeout;
  const queryRe = new RegExp(String(query), 'i');
  let selected = false;
  while (Date.now() < deadline && !selected) {
    const options = page.getByRole('option');
    const count = await options.count().catch(() => 0);
    if (count > 0) {
      const firstText = (await options.first().innerText().catch(() => '')).trim();
      if (/no records/i.test(firstText) || /searching/i.test(firstText)) {
        await page.waitForTimeout(300);
        continue;
      }
      // Prefer a match that actually contains the query text.
      const matching = options.filter({ hasText: queryRe }).first();
      const target = (await matching.count().catch(() => 0)) > 0 ? matching : options.first();
      try {
        await target.click({ timeout: 3000 });
        selected = true;
        break;
      } catch {
        // The dropdown re-renders on each keystroke; retry on next loop tick.
      }
    }
    await page.waitForTimeout(300);
  }
  if (!selected) {
    throw new Error(`pickAutocomplete: could not select suggestion for "${query}"`);
  }
  await page.waitForTimeout(400);
}

/**
 * Opens an OrangeHRM `.oxd-select-text` dropdown and clicks the option whose
 * text matches `text`. Falls back to the first non-placeholder option when the
 * exact match isn't found — useful when the demo data fluctuates.
 * Retries the open click once because OrangeHRM's Vue select occasionally
 * toggles on the first mousedown and then re-closes before the dropdown
 * mounts to the DOM.
 */
async function pickSelect(page, select, text) {
  await select.scrollIntoViewIfNeeded().catch(() => {});
  await select.click();
  await page.waitForTimeout(400);
  let n = await page.locator('[role="option"]').count().catch(() => 0);
  if (n === 0) {
    await select.click();
    await page.waitForTimeout(400);
    n = await page.locator('[role="option"]').count().catch(() => 0);
  }
  if (n === 0) {
    throw new Error('pickSelect: dropdown did not open');
  }
  if (text) {
    const exact = page.locator('[role="option"]', { hasText: text }).first();
    if (await exact.isVisible({ timeout: 1500 }).catch(() => false)) {
      await exact.click();
      return text;
    }
  }
  const all = page.locator('[role="option"]');
  const total = await all.count();
  for (let i = 0; i < total; i += 1) {
    const t = (await all.nth(i).innerText()).trim();
    if (t && !/^-- select --$/i.test(t) && !/^select$/i.test(t)) {
      await all.nth(i).click();
      return t;
    }
  }
  throw new Error('pickSelect: no selectable option found');
}

/**
 * Dynamically discovers an employee on the current demo by calling the PIM
 * API. The public demo is modified constantly by other users so hard-coded
 * names (Paul Collings etc.) don't persist. Prefers employees whose full
 * name matches the autocomplete regex reliably (ASCII-only, >=3 chars).
 */
async function discoverEmployee(page, searchTerm = 'a') {
  const emp = await page.evaluate(async (q) => {
    const resp = await fetch(
      `/web/index.php/api/v2/pim/employees?limit=20&nameOrId=${encodeURIComponent(q)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!resp.ok) return null;
    const j = await resp.json();
    const d = (j && j.data) || [];
    const isClean = (s) => /^[A-Za-z][A-Za-z ]{2,}$/.test(s || '');
    const pick =
      d.find((e) => isClean(e.firstName) && isClean(e.lastName)) ||
      d.find((e) => isClean(e.firstName)) ||
      d[0];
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
  getFutureWorkingDate,
  getFormattedDate,
  getWeekStart,
  waitAndClick,
  waitForToast,
  groupByLabel,
  clearInput,
  setInput,
  pickAutocomplete,
  pickSelect,
  discoverEmployee,
  expect,
};

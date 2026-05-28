/**
 * dataTools.js — Read fixtures and test case documentation
 *
 * Read-only file operations against the Playwright project.
 * discoverEmployee uses fetch against OrangeHRM demo API (no browser).
 */

import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { FIXTURES_DIR, TESTCASES_MD } from '../config.js';

const FIXTURE_MAP = {
  users: 'users.json',
  employees: 'employees.json',
  leave: 'leave.json',
  recruitment: 'recruitment.json',
  time: 'time.json',
};

const BASE_URL = 'https://opensource-demo.orangehrmlive.com';

/**
 * @param {string} module
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getFixture(module) {
  const file = FIXTURE_MAP[module];
  if (!file) {
    return {
      content: [{
        type: 'text',
        text: `Unknown fixture "${module}". Available: ${Object.keys(FIXTURE_MAP).join(', ')}`,
      }],
    };
  }

  const full = path.join(FIXTURES_DIR, file);
  if (!existsSync(full)) {
    return { content: [{ type: 'text', text: `Fixture file not found: ${full}` }] };
  }

  const raw = readFileSync(full, 'utf8');
  try {
    const json = JSON.parse(raw);
    return { content: [{ type: 'text', text: JSON.stringify(json, null, 2) }] };
  } catch (e) {
    return { content: [{ type: 'text', text: `Invalid JSON in ${file}: ${e.message}` }] };
  }
}

/**
 * Parse testcases.md for TC listings.
 * @returns {Array<{ tcId: string, module: string, title: string }>}
 */
function parseAllTestCases() {
  if (!existsSync(TESTCASES_MD)) return [];

  const md = readFileSync(TESTCASES_MD, 'utf8');
  const lines = md.split('\n');
  let currentModule = 'unknown';
  const cases = [];

  for (const line of lines) {
    const modMatch = line.match(/^## Module \d+ — (.+)$/);
    if (modMatch) {
      currentModule = modMatch[1].trim();
      continue;
    }
    const tcMatch = line.match(/^### (TC\d{3}) — (.+)$/);
    if (tcMatch) {
      cases.push({
        tcId: tcMatch[1].toUpperCase(),
        module: currentModule,
        title: tcMatch[2].trim(),
      });
    }
  }

  return cases;
}

/**
 * @param {string} [module]
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function listTestCases(module) {
  const all = parseAllTestCases();
  if (!all.length) {
    return { content: [{ type: 'text', text: `Could not parse ${TESTCASES_MD}` }] };
  }

  const filtered = module
    ? all.filter((c) => c.module.toLowerCase().includes(module.toLowerCase()))
    : all;

  if (!filtered.length) {
    return {
      content: [{
        type: 'text',
        text: `No test cases found for module "${module}".`,
      }],
    };
  }

  const lines = [`${filtered.length} test case(s):\n`];
  for (const c of filtered) {
    lines.push(`  ${c.tcId} [${c.module}] — ${c.title}`);
  }
  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * @param {string} tcId
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getTcDefinition(tcId) {
  const id = tcId.toUpperCase();
  if (!existsSync(TESTCASES_MD)) {
    return { content: [{ type: 'text', text: `testcases.md not found at ${TESTCASES_MD}` }] };
  }

  const md = readFileSync(TESTCASES_MD, 'utf8');
  const startRe = new RegExp(`^### ${id} —`, 'm');
  const startMatch = md.match(startRe);
  if (!startMatch) {
    return { content: [{ type: 'text', text: `No definition found for ${id} in testcases.md` }] };
  }

  const startIdx = startMatch.index;
  const rest = md.slice(startIdx + 1);
  const nextIdx = rest.search(/^### TC\d{3} —/m);
  const section = nextIdx === -1 ? md.slice(startIdx) : md.slice(startIdx, startIdx + 1 + nextIdx);

  return { content: [{ type: 'text', text: section.trim() }] };
}

/**
 * Mirror discoverEmployee from orangehrm-testing/utils/helpers.js using fetch.
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function discoverEmployee() {
  try {
    const headers = { Accept: 'application/json' };
    const empResp = await fetch(
      `${BASE_URL}/web/index.php/api/v2/pim/employees?limit=100&offset=0`,
      { headers }
    );

    if (!empResp.ok) {
      return {
        content: [{
          type: 'text',
          text: `PIM API error ${empResp.status}. Demo may be down.`,
        }],
      };
    }

    const json = await empResp.json();
    let data = json?.data || [];
    if (!data.length) {
      return { content: [{ type: 'text', text: 'No employees returned from demo API.' }] };
    }

    const isHumanName = (e) =>
      e.firstName &&
      e.lastName &&
      e.firstName.length >= 3 &&
      /^[A-Za-z][A-Za-z\s'-]*$/.test(e.firstName) &&
      /^[A-Za-z][A-Za-z\s'-]*$/.test(e.lastName) &&
      !/\d/.test(`${e.firstName}${e.lastName}`);

    const pick =
      data.find(isHumanName) ||
      data.find((e) => e.firstName && e.lastName && /^[A-Za-z]/.test(e.firstName)) ||
      data[0];

    const fullName = [pick.firstName, pick.middleName, pick.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    const result = {
      firstName: pick.firstName,
      lastName: pick.lastName || '',
      middleName: pick.middleName || '',
      fullName,
      empNumber: pick.empNumber ?? pick.employeeId ?? pick.id,
    };

    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
  } catch (e) {
    return {
      content: [{
        type: 'text',
        text: `discoverEmployee failed: ${e.message}`,
      }],
    };
  }
}

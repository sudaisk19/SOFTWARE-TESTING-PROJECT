/**
 * pipelineTools.js — Combined workflows (run + report + file bugs)
 *
 * Chains testRunner, failureTools, reportTools, and jiraTools
 * into single high-level commands for Cursor.
 */

import { existsSync } from 'fs';
import { spawnSync } from 'child_process';
import { PROJECT_ROOT, PLAYWRIGHT, JIRA, SMOKE_TC_IDS } from '../config.js';
import * as testRunner from './testRunner.js';
import * as reportTools from './reportTools.js';
import * as failureTools from './failureTools.js';
import * as jiraTools from './jiraTools.js';
import { appendRunHistory } from './history.js';

/**
 * @param {string} [module]
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function runAndReport(module) {
  const runResult = module
    ? await testRunner.runModule(module)
    : await testRunner.runAll();

  const allureResult = await reportTools.getAllureSummary();

  const text = [
    '=== Test Run ===',
    runResult.content[0].text,
    '',
    '=== Allure Summary ===',
    allureResult.content[0].text,
  ].join('\n');

  return { content: [{ type: 'text', text }] };
}

/**
 * @param {string} [module]
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function autoFileBugs(module) {
  const runResult = module
    ? await testRunner.runModule(module)
    : await testRunner.runAll();

  const failuresResult = await failureTools.listFailures();
  const failureText = failuresResult.content[0].text;

  const tcIds = [...failureText.matchAll(/• (TC\d{3})/g)].map((m) => m[1]);
  const uniqueIds = [...new Set(tcIds)];

  let filed = 0;
  let skipped = 0;
  const details = [];

  for (const tcId of uniqueIds) {
    const dup = await jiraTools.checkDuplicateBug(tcId);
    const dupText = dup.content[0].text;
    if (dupText.includes('Duplicate candidate') || dupText.includes('Existing issue')) {
      skipped += 1;
      details.push(`  ${tcId}: skipped (duplicate)`);
      continue;
    }

    const created = await jiraTools.createBug({ tcId });
    const createdText = created.content[0].text;
    if (createdText.startsWith('Created bug')) {
      filed += 1;
      details.push(`  ${tcId}: filed`);
    } else if (createdText.includes('Duplicate skipped')) {
      skipped += 1;
      details.push(`  ${tcId}: skipped`);
    } else {
      details.push(`  ${tcId}: ${createdText.split('\n')[0]}`);
    }
  }

  const text = [
    '=== Test Run ===',
    runResult.content[0].text,
    '',
    '=== Auto File Bugs ===',
    `Filed: ${filed}, Skipped: ${skipped}, TCs processed: ${uniqueIds.length}`,
    ...details,
  ].join('\n');

  return { content: [{ type: 'text', text }] };
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function runSmokeSuite() {
  const lines = ['Smoke suite results:\n'];

  const loginTcs = ['TC001', 'TC002'];
  const timeTcs = ['TC024', 'TC025'];
  const chromiumTcs = ['TC004', 'TC008', 'TC012'];

  if (loginTcs.length) {
    const { stdout, timedOut } = testRunner.runPlaywright(
      ['--project=login-tests', '--grep', loginTcs.join('|')],
      180_000
    );
    if (timedOut) lines.push('Login: timed out');
    else {
      const results = testRunner.parseJsonReport(stdout);
      appendRunHistory(results, 'smoke-login');
      lines.push(`Login: ${formatSmoke(results)}`);
    }
  }

  if (chromiumTcs.length) {
    const { stdout, timedOut } = testRunner.runPlaywright(
      ['--project=chromium', '--grep', chromiumTcs.join('|')],
      180_000
    );
    if (timedOut) lines.push('Chromium: timed out');
    else {
      const results = testRunner.parseJsonReport(stdout);
      appendRunHistory(results, 'smoke-chromium');
      lines.push(`Chromium: ${formatSmoke(results)}`);
    }
  }

  if (timeTcs.length) {
    const { stdout, timedOut } = testRunner.runPlaywright(
      ['--project=time-serial', '--grep', timeTcs.join('|')],
      180_000
    );
    if (timedOut) lines.push('Time: timed out');
    else {
      const results = testRunner.parseJsonReport(stdout);
      appendRunHistory(results, 'smoke-time');
      lines.push(`Time: ${formatSmoke(results)}`);
    }
  }

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

function formatSmoke(results) {
  const passed = results.filter((r) => r.status === 'passed').length;
  const failed = results.length - passed;
  return `${passed} passed, ${failed} failed (${results.length} tests)`;
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function healthCheck() {
  const lines = ['OrangeHRM MCP Health Check\n'];

  if (existsSync(PROJECT_ROOT)) {
    lines.push(`✓ PROJECT_ROOT exists: ${PROJECT_ROOT}`);
  } else {
    lines.push(`✗ PROJECT_ROOT missing: ${PROJECT_ROOT}`);
  }

  if (existsSync(PLAYWRIGHT.configFile)) {
    lines.push('✓ playwright.config.js found');
  } else {
    lines.push('✗ playwright.config.js not found');
  }

  if (existsSync(PLAYWRIGHT.authFile)) {
    lines.push('✓ auth.json found (globalSetup has run)');
  } else {
    lines.push('⚠ auth.json missing — run tests in orangehrm-testing once to generate it');
  }

  const pw = spawnSync('npx', ['playwright', '--version'], {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    timeout: 30_000,
  });
  if (pw.status === 0) {
    lines.push(`✓ Playwright: ${(pw.stdout || '').trim()}`);
  } else {
    lines.push(`✗ Playwright CLI failed: ${(pw.stderr || pw.stdout || '').slice(0, 200)}`);
  }

  const allure = spawnSync('npx', ['allure', '--version'], {
    cwd: PROJECT_ROOT,
    encoding: 'utf8',
    timeout: 30_000,
  });
  if (allure.status === 0) {
    lines.push(`✓ Allure: ${(allure.stdout || '').trim()}`);
  } else {
    lines.push('⚠ Allure CLI not available (optional — npm i in orangehrm-testing)');
  }

  if (JIRA.baseUrl && JIRA.token && JIRA.email) {
    const auth = Buffer.from(`${JIRA.email}:${JIRA.token}`).toString('base64');
    try {
      const res = await fetch(`${JIRA.baseUrl.replace(/\/$/, '')}/rest/api/3/myself`, {
        headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
      });
      if (res.ok) {
        const me = await res.json();
        lines.push(`✓ Jira API reachable as ${me.displayName || me.emailAddress}`);
      } else {
        lines.push(`✗ Jira API ${res.status} — check token and email`);
      }
    } catch (e) {
      lines.push(`✗ Jira unreachable: ${e.message}`);
    }
  } else {
    lines.push('⚠ Jira not fully configured (set JIRA_* in .env)');
  }

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

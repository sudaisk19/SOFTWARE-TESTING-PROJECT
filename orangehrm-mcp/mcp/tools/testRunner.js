/**
 * testRunner.js — Playwright Test Execution Tools
 *
 * WHAT THIS FILE DOES:
 * Runs Playwright tests by spawning child processes and returns structured results.
 *
 * WHY child_process.spawnSync?
 * spawnSync runs a command and WAITS for it to finish before continuing.
 * The tool handler must return a result — we cannot return before the test finishes.
 *
 * WHY NOT exec or execSync?
 * exec runs asynchronously (callback-based), harder to integrate with async/await.
 * spawnSync gives us: stdout, stderr, exit code, and signal all in one object.
 *
 * HOW PLAYWRIGHT JSON REPORTER WORKS:
 * We pass --reporter=json to Playwright which outputs a JSON object to stdout.
 * We parse this JSON to extract test titles, pass/fail status, duration, and errors.
 */

import { spawnSync } from 'child_process';
import { existsSync, readdirSync } from 'fs';
import { PROJECT_ROOT, SPEC_MAP, PLAYWRIGHT, TC_PROJECT_MAP } from '../config.js';
import { appendRunHistory, getLastRunSummary } from './history.js';

/**
 * Resolve Playwright --project flag for a TC id or default chromium.
 * @param {string} [tcId]
 * @returns {string[]}
 */
export function projectArgsForTc(tcId) {
  if (!tcId) return ['--project=chromium'];
  const project = TC_PROJECT_MAP[tcId.toUpperCase()];
  return project ? [`--project=${project}`] : ['--project=chromium'];
}

/**
 * @param {string[]} args - Arguments after "playwright test"
 * @param {number} [timeout]
 * @returns {{ stdout: string, stderr: string, exitCode: number, timedOut: boolean }}
 */
export function runPlaywright(args, timeout = 120_000) {
  const result = spawnSync(
    'npx',
    ['playwright', 'test', '--reporter=json', ...args],
    {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      timeout,
      env: { ...process.env, FORCE_COLOR: '0' },
    }
  );
  return {
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    exitCode: result.status ?? 1,
    timedOut: result.signal === 'SIGTERM',
  };
}

/**
 * Walk Playwright JSON report tree recursively.
 * @param {string} stdout
 * @returns {Array<{ title: string, status: string, duration: number, error: string|null, stack: string|null }>}
 */
/**
 * Playwright prints globalSetup/teardown logs on stdout before JSON.
 * Extract the report object starting at {"config": or {"suites":.
 * @param {string} stdout
 * @returns {string}
 */
function extractReportJson(stdout) {
  const markers = ['{"config"', '{\n  "config"', '{"suites"', '{\n  "suites"'];
  let start = -1;
  for (const m of markers) {
    const idx = stdout.indexOf(m);
    if (idx !== -1 && (start === -1 || idx < start)) start = idx;
  }
  if (start === -1) return stdout.trim();
  return stdout.slice(start).trim();
}

export function parseJsonReport(stdout) {
  try {
    const json = JSON.parse(extractReportJson(stdout));
    const results = [];

    function walk(suite) {
      for (const spec of suite.specs || []) {
        for (const test of spec.tests || []) {
          const result = test.results?.[0] || {};
          results.push({
            title: spec.title,
            status: result.status || 'unknown',
            duration: result.duration || 0,
            error: result.error?.message || null,
            stack: result.error?.stack || null,
          });
        }
      }
      for (const child of suite.suites || []) walk(child);
    }

    for (const suite of json.suites || []) walk(suite);
    return results;
  } catch (e) {
    console.error('[testRunner] JSON parse failed:', e.message);
    return [];
  }
}

/**
 * @param {Array} results
 * @param {string} label
 * @returns {string}
 */
function formatResults(results, label) {
  const passed = results.filter((r) => r.status === 'passed');
  const failed = results.filter((r) => r.status !== 'passed');
  const lines = [
    `${label}: ${passed.length} passed, ${failed.length} failed out of ${results.length} tests`,
  ];

  for (const r of results) {
    const icon = r.status === 'passed' ? '✓' : '✗';
    lines.push(`  ${icon} ${r.title} (${r.duration}ms)`);
    if (r.error) {
      lines.push(`    Error: ${r.error.split('\n')[0]}`);
    }
  }
  return lines.join('\n');
}

/**
 * @param {string} tcId
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function runTest(tcId) {
  const id = tcId.toUpperCase();
  const { stdout, stderr, timedOut } = runPlaywright([
    ...projectArgsForTc(id),
    '--grep',
    id,
  ]);

  if (timedOut) {
    return { content: [{ type: 'text', text: `TC ${id} timed out after 2 minutes.` }] };
  }

  const results = parseJsonReport(stdout);
  appendRunHistory(results, `tc:${id}`);

  if (results.length === 0) {
    return {
      content: [{
        type: 'text',
        text: `No test found matching "${id}".\n\nStderr: ${stderr.substring(0, 500)}`,
      }],
    };
  }

  return { content: [{ type: 'text', text: formatResults(results, `TC ${id}`) }] };
}

/**
 * @param {string} module
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function runModule(module) {
  const spec = SPEC_MAP[module.toLowerCase()];
  if (!spec) {
    return {
      content: [{
        type: 'text',
        text: `Unknown module "${module}". Available: ${Object.keys(SPEC_MAP).join(', ')}`,
      }],
    };
  }

  let projectFlag = ['--project=chromium'];
  if (module === 'login') projectFlag = ['--project=login-tests'];
  if (module === 'time') projectFlag = ['--project=time-serial'];

  const { stdout } = runPlaywright([...projectFlag, spec], 300_000);
  const results = parseJsonReport(stdout);
  appendRunHistory(results, `module:${module}`);
  return { content: [{ type: 'text', text: formatResults(results, `Module: ${module}`) }] };
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function runAll() {
  const { stdout, timedOut } = runPlaywright(
    ['--project=chromium', '--project=login-tests', '--project=time-serial'],
    600_000
  );

  if (timedOut) {
    return { content: [{ type: 'text', text: 'Full suite timed out after 10 minutes.' }] };
  }

  const results = parseJsonReport(stdout);
  appendRunHistory(results, 'full-suite');
  return { content: [{ type: 'text', text: formatResults(results, 'Full suite') }] };
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getLastResults() {
  const lines = [];
  const summary = getLastRunSummary();
  if (summary) {
    lines.push(
      `Last MCP run (${summary.label}) at ${summary.timestamp}:`,
      `  ${summary.passed} passed, ${summary.failed} failed (${summary.total} tests)`
    );
  } else {
    lines.push('No run history in .mcp-cache yet. Run a test first.');
  }

  const resultsDir = PLAYWRIGHT.resultsDir;
  if (!existsSync(resultsDir)) {
    lines.push('\nNo test-results/ folder found. Run tests first.');
    return { content: [{ type: 'text', text: lines.join('\n') }] };
  }

  const dirs = readdirSync(resultsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  if (dirs.length === 0) {
    lines.push('\ntest-results/ is empty — all passed or no artifacts yet.');
  } else {
    lines.push(`\ntest-results/ has ${dirs.length} artifact folder(s):`);
    lines.push(dirs.slice(0, 20).join('\n'));
    if (dirs.length > 20) lines.push(`... and ${dirs.length - 20} more`);
  }

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

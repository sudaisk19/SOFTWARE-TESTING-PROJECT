/**
 * failureTools.js — Test Failure Analysis
 *
 * HOW PLAYWRIGHT WRITES FAILURE DATA:
 * When a test fails, Playwright creates a folder in test-results/ named like:
 *   test-results/{spec-file}-{test-title}-{project}/
 *
 * Inside each folder (version-dependent):
 *   error-context.md, error.txt, test-failed-1.png, trace.zip, video.webm
 *
 * This suite also attaches screenshots via captureAfterEach in specs.
 * We scan multiple filenames because Playwright versions differ.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import path from 'path';
import { PLAYWRIGHT } from '../config.js';
import { getFlakinessMap } from './history.js';

const ERROR_FILES = ['error-context.md', 'error.txt', 'stderr.txt', 'stderr'];
const SCREENSHOT_FILES = [
  'test-failed-1.png',
  'screenshot.png',
  'screenshot-failed.png',
  'screenshot-failed-1.png',
];

/**
 * @returns {string[]}
 */
function listResultDirs() {
  const dir = PLAYWRIGHT.resultsDir;
  if (!existsSync(dir)) return [];

  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(dir, d.name));
}

/**
 * @param {string} tcId
 * @returns {string[]}
 */
export function findResultDirsForTc(tcId) {
  const needle = tcId.toUpperCase();
  return listResultDirs().filter((p) => path.basename(p).toUpperCase().includes(needle));
}

/**
 * @param {string} dir
 * @returns {string|null}
 */
function readFirstExistingFile(dir, names) {
  for (const name of names) {
    const full = path.join(dir, name);
    if (existsSync(full)) {
      try {
        return readFileSync(full, 'utf8');
      } catch {
        return `(binary or unreadable: ${full})`;
      }
    }
  }
  return null;
}

/**
 * @param {string} dir
 * @returns {string|null}
 */
function findScreenshotPath(dir) {
  for (const name of SCREENSHOT_FILES) {
    const full = path.join(dir, name);
    if (existsSync(full)) return full;
  }
  const nested = readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile());
  for (const f of nested) {
    if (f.name.endsWith('.png')) return path.join(dir, f.name);
  }
  return null;
}

/**
 * Extract TC id from folder name or path.
 * @param {string} folderPath
 * @returns {string|null}
 */
function extractTcId(folderPath) {
  const match = path.basename(folderPath).match(/TC\d{3}/i);
  return match ? match[0].toUpperCase() : null;
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function listFailures() {
  const dirs = listResultDirs();
  if (!dirs.length) {
    return {
      content: [{
        type: 'text',
        text: 'No test-results/ folders found. Run tests first or all tests passed.',
      }],
    };
  }

  const lines = [`Found ${dirs.length} result folder(s):\n`];

  for (const dir of dirs) {
    const tcId = extractTcId(dir) || 'unknown';
    const err = readFirstExistingFile(dir, ERROR_FILES);
    const screenshot = findScreenshotPath(dir);
    const errLine = err ? err.split('\n')[0].slice(0, 120) : '(no error file)';
    lines.push(`• ${tcId} — ${path.basename(dir)}`);
    lines.push(`  Error: ${errLine}`);
    if (screenshot) lines.push(`  Screenshot: ${screenshot}`);
  }

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function listFlakyTests() {
  const map = getFlakinessMap(5);
  const flaky = Object.entries(map)
    .filter(([, v]) => v.pass > 0 && v.fail > 0)
    .sort((a, b) => b[1].score - a[1].score);

  if (!flaky.length) {
    return {
      content: [{
        type: 'text',
        text: 'No flaky tests detected in the last 5 runs (need mixed pass/fail for same TC).',
      }],
    };
  }

  const lines = ['Flaky tests (mixed pass/fail in last 5 runs):\n'];
  for (const [tcId, v] of flaky) {
    lines.push(`• ${tcId}: ${v.pass} passed, ${v.fail} failed (flakiness score ${v.score.toFixed(2)})`);
  }
  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * @param {string} tcId
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getErrorLog(tcId) {
  const id = tcId.toUpperCase();
  const dirs = findResultDirsForTc(id);

  if (!dirs.length) {
    return {
      content: [{
        type: 'text',
        text: `No test-results folder found for ${id}. Run the test and ensure it fails, or check grep matches the title.`,
      }],
    };
  }

  const dir = dirs.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  const err = readFirstExistingFile(dir, ERROR_FILES);

  if (!err) {
    return {
      content: [{
        type: 'text',
        text: `Result folder exists but no error file found:\n${dir}\n\nTry re-running with --trace on-first-retry.`,
      }],
    };
  }

  return {
    content: [{
      type: 'text',
      text: `Error log for ${id} (${path.basename(dir)}):\n\n${err}`,
    }],
  };
}

/**
 * @param {string} tcId
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getScreenshot(tcId) {
  const id = tcId.toUpperCase();
  const dirs = findResultDirsForTc(id);

  if (!dirs.length) {
    return {
      content: [{
        type: 'text',
        text: `No test-results folder for ${id}. Screenshot is created on failure.`,
      }],
    };
  }

  const dir = dirs.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  const screenshot = findScreenshotPath(dir);
  const trace = path.join(dir, 'trace.zip');
  const video = path.join(dir, 'video.webm');

  const lines = [`Artifacts for ${id} in ${dir}:`];
  if (screenshot) lines.push(`Screenshot: ${screenshot}`);
  else lines.push('Screenshot: not found');
  if (existsSync(trace)) lines.push(`Trace: ${trace}`);
  if (existsSync(video)) lines.push(`Video: ${video}`);

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * Internal: raw error text for Jira (used by jiraTools).
 * @param {string} tcId
 * @returns {string}
 */
export function getErrorTextForJira(tcId) {
  const dirs = findResultDirsForTc(tcId.toUpperCase());
  if (!dirs.length) return 'No failure artifacts found.';
  const dir = dirs[0];
  return readFirstExistingFile(dir, ERROR_FILES) || 'Test failed (no error file captured).';
}

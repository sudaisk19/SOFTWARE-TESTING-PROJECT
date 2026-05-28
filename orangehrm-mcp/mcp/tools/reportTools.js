/**
 * reportTools.js — Allure results parsing and pass-rate summaries
 *
 * Allure Playwright writes *-result.json files under allure-results/.
 * Each file contains: name, status, start, stop, labels (testId, module, suite).
 */

import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import { PLAYWRIGHT, TESTCASES_MD } from '../config.js';
import { getHistory, getFlakinessMap } from './history.js';

/**
 * @returns {Array<object>}
 */
function loadAllureResults() {
  const dir = PLAYWRIGHT.allureResults;
  if (!existsSync(dir)) return [];

  return readdirSync(dir)
    .filter((f) => f.endsWith('-result.json'))
    .map((f) => {
      try {
        return JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
      } catch (e) {
        console.error('[reportTools] Skip bad file:', f, e.message);
        return null;
      }
    })
    .filter(Boolean);
}

/**
 * @param {object} result
 * @returns {string|null}
 */
function labelValue(result, name) {
  const labels = result.labels || [];
  const found = labels.find((l) => l.name === name);
  return found?.value || null;
}

/**
 * @param {object} result
 * @returns {string|null}
 */
function tcIdFromResult(result) {
  return (
    labelValue(result, 'testId') ||
    result.name?.match(/TC\d{3}/i)?.[0]?.toUpperCase() ||
    null
  );
}

/**
 * @param {Array<object>} results
 * @param {string} [moduleFilter]
 * @returns {Array<object>}
 */
function filterByModule(results, moduleFilter) {
  if (!moduleFilter) return results;
  const mod = moduleFilter.toLowerCase();
  return results.filter((r) => {
    const m = labelValue(r, 'module') || '';
    return m.toLowerCase().includes(mod);
  });
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getAllureSummary() {
  const results = loadAllureResults();
  if (!results.length) {
    return {
      content: [{
        type: 'text',
        text: 'No allure-results/ JSON files found. Run tests first (Allure reporter is enabled in playwright.config.js).',
      }],
    };
  }

  const counts = { passed: 0, failed: 0, broken: 0, skipped: 0, other: 0 };
  for (const r of results) {
    const s = (r.status || 'unknown').toLowerCase();
    if (counts[s] !== undefined) counts[s] += 1;
    else counts.other += 1;
  }

  const total = results.length;
  const passRate = total ? ((counts.passed / total) * 100).toFixed(1) : '0';

  const text = [
    'Allure summary (from allure-results/):',
    `  Total:   ${total}`,
    `  Passed:  ${counts.passed}`,
    `  Failed:  ${counts.failed}`,
    `  Broken:  ${counts.broken}`,
    `  Skipped: ${counts.skipped}`,
    `  Pass rate: ${passRate}%`,
  ].join('\n');

  return { content: [{ type: 'text', text }] };
}

/**
 * @param {string} [module]
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getPassRate(module) {
  const results = filterByModule(loadAllureResults(), module);
  if (!results.length) {
    return {
      content: [{
        type: 'text',
        text: module
          ? `No Allure results for module "${module}". Run that module's tests first.`
          : 'No allure-results/ found. Run tests first.',
      }],
    };
  }

  const passed = results.filter((r) => r.status === 'passed').length;
  const total = results.length;
  const rate = ((passed / total) * 100).toFixed(1);

  const history = getHistory();
  let trend = '';
  if (history.runs?.length >= 2) {
    const prev = history.runs[history.runs.length - 2];
    const prevPassed = prev.results.filter((r) => r.status === 'passed').length;
    const prevTotal = prev.results.length || 1;
    const prevRate = (prevPassed / prevTotal) * 100;
    const diff = (parseFloat(rate) - prevRate).toFixed(1);
    trend = `\nTrend vs previous MCP run: ${diff >= 0 ? '+' : ''}${diff}%`;
  }

  const scope = module ? `Module: ${module}` : 'Overall suite';
  return {
    content: [{
      type: 'text',
      text: `${scope}\n  Pass rate: ${rate}% (${passed}/${total} tests)${trend}`,
    }],
  };
}

/**
 * @param {string} tcId
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getTestHistory(tcId) {
  const id = tcId.toUpperCase();
  const { entries } = getHistory(id);

  if (!entries.length) {
    return {
      content: [{
        type: 'text',
        text: `No MCP run history for ${id}. Run the test via run_test first.`,
      }],
    };
  }

  const lines = [`Run history for ${id} (${entries.length} entries):\n`];
  for (const e of entries) {
    lines.push(`  ${e.timestamp} — ${e.status} (${e.label})`);
  }

  const passed = entries.filter((e) => e.status === 'passed').length;
  const failed = entries.length - passed;
  lines.push(`\nSummary: ${passed} passed, ${failed} failed/timedOut`);

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getFlakinessScore() {
  const map = getFlakinessMap(5);
  const entries = Object.entries(map).sort((a, b) => b[1].score - a[1].score);

  if (!entries.length) {
    return {
      content: [{
        type: 'text',
        text: 'No history yet. Run tests multiple times to build flakiness scores.',
      }],
    };
  }

  const lines = ['Flakiness scores (last 5 runs, 0=stable pass, 1=stable fail):\n'];
  for (const [tcId, v] of entries) {
    lines.push(
      `  ${tcId}: score ${v.score.toFixed(2)} (${v.pass} pass, ${v.fail} fail)`
    );
  }

  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * Parse module names from testcases.md overview table (fallback).
 * @returns {string[]}
 */
export function listModulesFromTestcases() {
  if (!existsSync(TESTCASES_MD)) return [];
  const md = readFileSync(TESTCASES_MD, 'utf8');
  const modules = [];
  const re = /\|\s*\d+\s*\|\s*\*\*([^*]+)\*\*/g;
  let m;
  while ((m = re.exec(md)) !== null) {
    modules.push(m[1].trim().toLowerCase().split('/')[0].trim());
  }
  return modules;
}

/**
 * history.js — Persist test run outcomes for flakiness and history tools
 *
 * WHY A LOCAL CACHE:
 * Allure results are overwritten each run. This JSON append-only log lets
 * reportTools and failureTools detect flaky tests across multiple MCP invocations.
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { MCP_ROOT } from '../config.js';

const CACHE_DIR = path.join(MCP_ROOT, '.mcp-cache');
const HISTORY_FILE = path.join(CACHE_DIR, 'run-history.json');
const MAX_RUNS = 50;
const DEFAULT_WINDOW = 5;

function ensureCache() {
  if (!existsSync(CACHE_DIR)) {
    mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function loadHistory() {
  ensureCache();
  if (!existsSync(HISTORY_FILE)) {
    return { runs: [] };
  }
  try {
    return JSON.parse(readFileSync(HISTORY_FILE, 'utf8'));
  } catch (e) {
    console.error('[history] Corrupt history file, resetting:', e.message);
    return { runs: [] };
  }
}

function saveHistory(data) {
  ensureCache();
  writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Append one run's flat results to history.
 * @param {Array<{ title: string, status: string, duration: number }>} results
 * @param {string} [label] - e.g. "TC011" or "module:leave"
 */
export function appendRunHistory(results, label = 'run') {
  const data = loadHistory();
  const tcResults = results.map((r) => {
    const match = r.title?.match(/TC\d{3}/i);
    return {
      tcId: match ? match[0].toUpperCase() : null,
      title: r.title,
      status: r.status,
      duration: r.duration || 0,
    };
  });

  data.runs.push({
    timestamp: new Date().toISOString(),
    label,
    results: tcResults,
  });

  if (data.runs.length > MAX_RUNS) {
    data.runs = data.runs.slice(-MAX_RUNS);
  }

  saveHistory(data);
}

/**
 * @param {string} [tcId] - If set, return history for one TC only
 * @returns {object}
 */
export function getHistory(tcId) {
  const data = loadHistory();
  if (!tcId) return data;

  const id = tcId.toUpperCase();
  const entries = [];
  for (const run of data.runs) {
    for (const r of run.results) {
      if (r.tcId === id) {
        entries.push({ timestamp: run.timestamp, status: r.status, label: run.label });
      }
    }
  }
  return { tcId: id, entries };
}

/**
 * Flakiness score per TC: 0 = always pass, 1 = always fail, ~0.5 = flaky
 * @param {number} [windowRuns]
 * @returns {Record<string, { pass: number, fail: number, score: number }>}
 */
export function getFlakinessMap(windowRuns = DEFAULT_WINDOW) {
  const data = loadHistory();
  const recent = data.runs.slice(-windowRuns);
  const map = {};

  for (const run of recent) {
    for (const r of run.results) {
      if (!r.tcId) continue;
      if (!map[r.tcId]) map[r.tcId] = { pass: 0, fail: 0, score: 0 };
      if (r.status === 'passed') map[r.tcId].pass += 1;
      else if (r.status === 'failed' || r.status === 'timedOut') map[r.tcId].fail += 1;
    }
  }

  for (const id of Object.keys(map)) {
    const { pass, fail } = map[id];
    const total = pass + fail;
    map[id].score = total === 0 ? 0 : fail / total;
  }

  return map;
}

/**
 * @returns {object|null} Last run metadata
 */
export function getLastRunSummary() {
  const data = loadHistory();
  if (!data.runs.length) return null;
  const last = data.runs[data.runs.length - 1];
  const passed = last.results.filter((r) => r.status === 'passed').length;
  const failed = last.results.filter((r) => r.status !== 'passed').length;
  return {
    timestamp: last.timestamp,
    label: last.label,
    passed,
    failed,
    total: last.results.length,
  };
}

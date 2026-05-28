/**
 * config.js — Central configuration for the OrangeHRM MCP server
 *
 * WHY THIS FILE EXISTS:
 * All environment variables, file paths, and Jira settings live here.
 * No other file should read process.env directly — they import from config.js.
 * This makes it easy to change paths in one place and have it affect all tools.
 *
 * HOW .env LOADING WORKS:
 * We manually parse the .env file instead of using dotenv.config() because
 * this server runs as a subprocess of Cursor. When Cursor launches "node mcp/server.js",
 * the working directory might not be where .env lives. We resolve the .env path
 * relative to THIS file's location using import.meta.url, which is always correct
 * regardless of where node was invoked from.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, existsSync } from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const envPath = path.resolve(__dirname, '../.env');

if (existsSync(envPath)) {
  const lines = readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.substring(0, eqIndex).trim();
    const val = trimmed.substring(eqIndex + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
  console.error('[config] .env loaded from:', envPath);
} else {
  console.error('[config] No .env file found at:', envPath, '— using system environment');
}

export const PROJECT_ROOT = process.env.PROJECT_ROOT
  || path.resolve(__dirname, '../../orangehrm-testing');

export const MCP_ROOT = path.resolve(__dirname, '..');

export const JIRA = {
  baseUrl:    process.env.JIRA_URL,
  token:      process.env.JIRA_API_TOKEN,
  email:      process.env.JIRA_EMAIL,
  projectKey: process.env.JIRA_PROJECT_KEY,
  issueType:  'Bug',
  priority:   'High',
  labels:     ['automated-test', 'orangehrm', 'playwright'],
};

export const PLAYWRIGHT = {
  configFile:    path.join(PROJECT_ROOT, 'playwright.config.js'),
  resultsDir:    path.join(PROJECT_ROOT, 'test-results'),
  reportDir:     path.join(PROJECT_ROOT, 'playwright-report'),
  allureResults: path.join(PROJECT_ROOT, 'allure-results'),
  allureReport:  path.join(PROJECT_ROOT, 'allure-report'),
  authFile:      path.join(PROJECT_ROOT, 'auth.json'),
};

export const FIXTURES_DIR = path.join(PROJECT_ROOT, 'fixtures');
export const TESTCASES_MD = path.join(PROJECT_ROOT, 'testcases.md');

export const SPEC_MAP = {
  login:       'tests/login.spec.js',
  employee:    'tests/employee.spec.js',
  leave:       'tests/leave.spec.js',
  admin:       'tests/admin.spec.js',
  recruitment: 'tests/recruitment.spec.js',
  myinfo:      'tests/myinfo.spec.js',
  directory:   'tests/directory.spec.js',
  time:        'tests/time.spec.js',
};

/** Maps TC id → Playwright project name (avoids duplicate runs across chromium + firefox). */
export const TC_PROJECT_MAP = {
  TC001: 'login-tests',
  TC002: 'login-tests',
  TC003: 'login-tests',
  TC023: 'time-serial',
  TC024: 'time-serial',
  TC025: 'time-serial',
};

export const SMOKE_TC_IDS = ['TC001', 'TC002', 'TC004', 'TC008', 'TC012', 'TC024', 'TC025'];

if (!process.env.JIRA_URL)         console.error('[config] WARNING: JIRA_URL not set');
if (!process.env.JIRA_API_TOKEN)   console.error('[config] WARNING: JIRA_API_TOKEN not set');
if (!process.env.JIRA_EMAIL)       console.error('[config] WARNING: JIRA_EMAIL not set');
if (!process.env.JIRA_PROJECT_KEY) console.error('[config] WARNING: JIRA_PROJECT_KEY not set');

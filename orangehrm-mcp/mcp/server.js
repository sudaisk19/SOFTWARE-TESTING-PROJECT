/**
 * server.js — MCP Server Entry Point
 *
 * MCP lets AI assistants call external tools over stdio (JSON-RPC 2.0).
 * NEVER use console.log() — stdout is reserved for the protocol.
 * ALWAYS use console.error() for debug output.
 *
 * Tool registration: server.tool(name, description, inputSchema, handler)
 * Handler return shape: { content: [{ type: 'text', text: string }] }
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

import * as testRunner from './tools/testRunner.js';
import * as failureTools from './tools/failureTools.js';
import * as reportTools from './tools/reportTools.js';
import * as jiraTools from './tools/jiraTools.js';
import * as dataTools from './tools/dataTools.js';
import * as pipelineTools from './tools/pipelineTools.js';
import { PROJECT_ROOT } from './config.js';

const server = new McpServer({
  name: 'orangehrm-test-suite',
  version: '1.0.0',
  description:
    'Run OrangeHRM Playwright tests, analyse failures, and file Jira bugs from Cursor',
});

// ─── GROUP 1: TEST RUNNER ─────────────────────────────────────────────────────

server.tool(
  'run_test',
  'Run a single Playwright test case by TC ID. Use when the user asks to run, ' +
    'execute, or check a specific test like TC001 or TC011. Returns pass/fail status, ' +
    'duration in milliseconds, and the full error message if it failed.',
  {
    tcId: z
      .string()
      .describe('The test case ID to run, e.g. "TC001" or "TC011". Must match the test title.'),
  },
  async ({ tcId }) => testRunner.runTest(tcId)
);

server.tool(
  'run_module',
  'Run all Playwright tests in a specific module/spec file. Use when the user asks ' +
    'to run all login tests, all leave tests, etc. Returns a summary of each test result.',
  {
    module: z
      .enum([
        'login',
        'employee',
        'leave',
        'admin',
        'recruitment',
        'myinfo',
        'directory',
        'time',
      ])
      .describe('The module name to run. Must be one of the 8 available modules.'),
  },
  async ({ module }) => testRunner.runModule(module)
);

server.tool(
  'run_all',
  'Run the complete test suite (all 25 test cases across all 8 modules). ' +
    'This takes several minutes. Returns total passed, failed, and a list of failures.',
  {},
  async () => testRunner.runAll()
);

server.tool(
  'get_last_results',
  'Get the results from the most recent test run without running tests again. ' +
    'Reads from test-results/ folder and MCP run history.',
  {},
  async () => testRunner.getLastResults()
);

// ─── GROUP 2: FAILURE ANALYSIS ────────────────────────────────────────────────

server.tool(
  'list_failures',
  'List all tests that failed in the last run. Returns TC ID, error summary, ' +
    'and screenshot path for each failure.',
  {},
  async () => failureTools.listFailures()
);

server.tool(
  'list_flaky_tests',
  'Identify flaky tests — mixed pass/fail across recent MCP runs.',
  {},
  async () => failureTools.listFlakyTests()
);

server.tool(
  'get_error_log',
  'Get the complete error message and stack trace for a specific failed test.',
  {
    tcId: z.string().describe('TC ID of the failed test, e.g. "TC011"'),
  },
  async ({ tcId }) => failureTools.getErrorLog(tcId)
);

server.tool(
  'get_screenshot',
  'Get the file path of the failure screenshot for a test.',
  {
    tcId: z.string().describe('TC ID to get screenshot for'),
  },
  async ({ tcId }) => failureTools.getScreenshot(tcId)
);

// ─── GROUP 3: ALLURE REPORT ───────────────────────────────────────────────────

server.tool(
  'get_allure_summary',
  'Get overall Allure summary: total, passed, failed, broken, skipped, pass rate.',
  {},
  async () => reportTools.getAllureSummary()
);

server.tool(
  'get_pass_rate',
  'Get pass rate for a module or the whole suite.',
  {
    module: z
      .string()
      .optional()
      .describe('Module name to filter by. Omit for overall pass rate.'),
  },
  async ({ module }) => reportTools.getPassRate(module)
);

server.tool(
  'get_test_history',
  'Get run history for a test case from MCP run cache.',
  {
    tcId: z.string().describe('TC ID, e.g. "TC011"'),
  },
  async ({ tcId }) => reportTools.getTestHistory(tcId)
);

server.tool(
  'get_flakiness_score',
  'Get flakiness scores for all tests sorted by instability (0=stable, 1=always fail).',
  {},
  async () => reportTools.getFlakinessScore()
);

// ─── GROUP 4: JIRA ────────────────────────────────────────────────────────────

server.tool(
  'create_bug',
  'Create a Jira bug from a Playwright failure. Checks duplicates first. Returns issue key and URL.',
  {
    tcId: z.string().describe('TC ID of the failed test, e.g. "TC011"'),
    summary: z.string().optional().describe('Custom bug summary'),
    priority: z
      .enum(['Highest', 'High', 'Medium', 'Low'])
      .optional()
      .describe('Jira priority'),
    assignee: z.string().optional().describe('Jira account ID to assign'),
  },
  async (args) => jiraTools.createBug(args)
);

server.tool(
  'get_open_bugs',
  'Get open Jira bugs created by automated tests.',
  {
    module: z.string().optional().describe('Filter by module label'),
  },
  async ({ module }) => jiraTools.getOpenBugs(module)
);

server.tool(
  'check_duplicate_bug',
  'Check if a Jira bug already exists for a TC ID.',
  {
    tcId: z.string().describe('TC ID to check, e.g. "TC011"'),
  },
  async ({ tcId }) => jiraTools.checkDuplicateBug(tcId)
);

server.tool(
  'update_bug_status',
  'Transition a Jira bug to a new status.',
  {
    issueKey: z.string().describe('Jira issue key, e.g. "SCRUM-5"'),
    status: z.string().describe('Target status name as shown in Jira'),
  },
  async (args) => jiraTools.updateBugStatus(args)
);

server.tool(
  'link_tc_to_issue',
  'Add a comment linking a TC ID to an existing Jira issue.',
  {
    tcId: z.string().describe('TC ID, e.g. "TC011"'),
    issueKey: z.string().describe('Existing issue key, e.g. "SCRUM-3"'),
  },
  async (args) => jiraTools.linkTcToIssue(args)
);

// ─── GROUP 5: DATA ────────────────────────────────────────────────────────────

server.tool(
  'get_fixture',
  'Read a test fixture JSON file (users, employees, leave, etc.).',
  {
    module: z
      .enum(['users', 'employees', 'leave', 'recruitment', 'time'])
      .describe('Which fixture file to read'),
  },
  async ({ module }) => dataTools.getFixture(module)
);

server.tool(
  'list_test_cases',
  'List all 25 test cases with IDs, modules, and descriptions.',
  {
    module: z.string().optional().describe('Filter by module name'),
  },
  async ({ module }) => dataTools.listTestCases(module)
);

server.tool(
  'get_tc_definition',
  'Get full step-by-step definition from testcases.md.',
  {
    tcId: z.string().describe('TC ID, e.g. "TC011"'),
  },
  async ({ tcId }) => dataTools.getTcDefinition(tcId)
);

server.tool(
  'discover_employee',
  'Find a real employee name from OrangeHRM demo PIM API (no browser).',
  {},
  async () => dataTools.discoverEmployee()
);

// ─── GROUP 6: PIPELINE ────────────────────────────────────────────────────────

server.tool(
  'run_and_report',
  'Run tests and return Allure summary in one command.',
  {
    module: z.string().optional().describe('Run only this module. Omit for full suite.'),
  },
  async ({ module }) => pipelineTools.runAndReport(module)
);

server.tool(
  'auto_file_bugs',
  'Run tests, find failures, and create Jira bugs (skips duplicates).',
  {
    module: z.string().optional().describe('Scope to one module'),
  },
  async ({ module }) => pipelineTools.autoFileBugs(module)
);

server.tool(
  'run_smoke_suite',
  'Run critical smoke tests: TC001, TC002, TC004, TC008, TC012, TC024, TC025.',
  {},
  async () => pipelineTools.runSmokeSuite()
);

server.tool(
  'health_check',
  'Verify Playwright, Allure, Jira, and project paths are configured.',
  {},
  async () => pipelineTools.healthCheck()
);

const transport = new StdioServerTransport();
await server.connect(transport);

console.error('[OrangeHRM MCP] Server started. All tools ready.');
console.error('[OrangeHRM MCP] Project root:', PROJECT_ROOT);

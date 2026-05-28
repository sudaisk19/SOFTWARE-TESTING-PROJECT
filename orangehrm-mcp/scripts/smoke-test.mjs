/**
 * Local smoke test without MCP Inspector — run: node scripts/smoke-test.mjs
 */
import { healthCheck } from '../mcp/tools/pipelineTools.js';
import { listFailures } from '../mcp/tools/failureTools.js';
import { listTestCases } from '../mcp/tools/dataTools.js';

const health = await healthCheck();
console.error('=== health_check ===');
console.error(health.content[0].text);

const cases = await listTestCases();
console.error('\n=== list_test_cases (first 5 lines) ===');
console.error(cases.content[0].text.split('\n').slice(0, 6).join('\n'));

const failures = await listFailures();
console.error('\n=== list_failures ===');
console.error(failures.content[0].text.split('\n').slice(0, 5).join('\n'));

console.error('\nSmoke script done. For run_test TC001, use MCP Inspector or Cursor.');

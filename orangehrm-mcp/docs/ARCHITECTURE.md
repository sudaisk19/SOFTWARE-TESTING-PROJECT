# OrangeHRM MCP — Architecture

## What this project is

`orangehrm-mcp` is a **standalone Node.js MCP server** that connects Cursor AI to:

1. **orangehrm-testing/** — Playwright E2E suite for OrangeHRM OS Demo
2. **Jira Cloud REST API v3** — automated bug filing from failures

It is **separate** from the test suite so that:

- Cursor launches one lightweight subprocess (`node mcp/server.js`)
- Test dependencies (Playwright browsers, Allure) stay in `orangehrm-testing/`
- Jira credentials live in MCP `.env`, not in test code

## What is MCP?

The **Model Context Protocol (MCP)** lets AI clients call **tools** you define:

- Each tool has a name, description, and input schema (Zod)
- The model chooses when to call a tool from the user’s request
- Your handler runs real work and returns **text** the model reads

Communication uses **JSON-RPC 2.0** over **stdio**:

```
Cursor  ──stdin──►  MCP server  ──stdout──►  Cursor
         ◄──stderr──  (debug logs only)
```

**Never use `console.log()`** in the server — it breaks the protocol. Use `console.error()` for logs.

## Component diagram

```
┌─────────────┐     stdio JSON-RPC      ┌──────────────────┐
│ Cursor chat │ ◄──────────────────────►│  mcp/server.js   │
└─────────────┘                         └────────┬─────────┘
                                                 │
           ┌─────────────────────────────────────┼─────────────────────────┐
           │                                     │                         │
           ▼                                     ▼                         ▼
   testRunner.js                          failureTools.js            jiraTools.js
   (spawnSync playwright)                (read test-results/)       (fetch Jira API)
           │                                     │
           ▼                                     ▼
   orangehrm-testing/                    reportTools.js
                                         (read allure-results/)
```

## Tool logic types

| Type | Examples | Mechanism |
|------|----------|-----------|
| **Shell** | `run_test`, `run_module` | `child_process.spawnSync('npx', ['playwright', 'test', ...])` |
| **File** | `list_failures`, `get_fixture` | `fs.readFileSync` under `PROJECT_ROOT` |
| **HTTP** | `create_bug`, `discover_employee` | `fetch` to Jira or OrangeHRM API |
| **Pipeline** | `auto_file_bugs`, `run_and_report` | Chains the above modules |

## Configuration

All paths and secrets flow through **[mcp/config.js](../mcp/config.js)**:

- Loads `.env` relative to `mcp/` (works when Cursor’s cwd differs)
- `PROJECT_ROOT` → Playwright project
- `JIRA` → base URL, email, token, project key

No other file should read `process.env` directly.

## Data flow: run test → file bug

1. User: “Run TC011 and file a bug if it fails”
2. Cursor calls `run_test({ tcId: "TC011" })`
3. `testRunner.js` runs `npx playwright test --project=chromium --grep TC011 --reporter=json`
4. JSON stdout is parsed; results appended to `.mcp-cache/run-history.json`
5. On failure, Cursor calls `create_bug({ tcId: "TC011" })`
6. `jiraTools.js` reads error from `test-results/`, checks JQL for duplicate, POSTs issue with ADF description

## Playwright project mapping

The demo suite uses multiple Playwright **projects** (login-tests, chromium, time-serial). The MCP server picks the right `--project` per TC to avoid running the same test in chromium **and** firefox twice.

## How to add a new tool

1. **Implement** handler in `mcp/tools/<module>.js`  
   - Return `{ content: [{ type: 'text', text: '...' }] }`  
   - Return helpful text on errors; avoid throwing to Cursor

2. **Register** in `mcp/server.js`:
   ```js
   server.tool('my_tool', 'Description for the AI', { arg: z.string() }, async ({ arg }) => myHandler(arg));
   ```

3. **Document** in `docs/TOOLS_REFERENCE.md`

4. **Test** with `npm run inspect` (MCP Inspector)

## SDK note

This project uses `@modelcontextprotocol/sdk` **^1.29.0** with `server.tool()`. SDK v2 prefers `registerTool()` — migrate when upgrading.

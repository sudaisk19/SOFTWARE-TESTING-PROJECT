# Setup Guide

## Prerequisites

- **Node.js 18+**
- **orangehrm-testing** Playwright project working locally
- **Jira Cloud** account with API token
- **Cursor** with MCP support

## 1. Install MCP server

```bash
cd orangehrm-mcp
npm install
```

## 2. Install Playwright suite

```bash
cd ../orangehrm-testing
npm install
npx playwright install chromium
```

Generate auth once:

```bash
npx playwright test --project=login-tests tests/login.spec.js
# globalSetup creates auth.json
```

## 3. Configure `.env`

Edit `orangehrm-mcp/.env`:

```env
PROJECT_ROOT=/absolute/path/to/orangehrm-testing
JIRA_URL=https://your-site.atlassian.net
JIRA_API_TOKEN=your_api_token
JIRA_EMAIL=you@example.com
JIRA_PROJECT_KEY=SCRUM
```

## 4. Wire Cursor

Create or edit **workspace root** `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "orangehrm-tests": {
      "command": "node",
      "args": ["/absolute/path/to/orangehrm-mcp/mcp/server.js"],
      "env": {
        "PROJECT_ROOT": "/absolute/path/to/orangehrm-testing",
        "JIRA_URL": "https://your-site.atlassian.net",
        "JIRA_EMAIL": "you@example.com",
        "JIRA_PROJECT_KEY": "SCRUM"
      }
    }
  }
}
```

Put `JIRA_API_TOKEN` in `.env` (loaded by config) — not in committed JSON.

Restart Cursor → Settings → MCP → confirm **orangehrm-tests** is green.

## 5. MCP Inspector

```bash
cd orangehrm-mcp
npm run inspect
```

Opens Inspector UI (~localhost:5173). Connect and call **health_check**.

## 6. Test health_check

Expected: PROJECT_ROOT ✓, playwright.config.js ✓, Playwright version, Jira reachable.

## 7. Test run_test

Call **run_test** with `{ "tcId": "TC001" }` (login project, no auth.json needed).

Then **TC011** (requires auth.json).

## 8. Test create_bug

Only after a real failure:

1. `run_test` TC that fails, or use existing `test-results/`
2. `check_duplicate_bug` → `create_bug`

## 9. First Cursor command

In chat: “Run health_check on orangehrm-tests MCP” or “Run TC001”.

## 10. SDK version

Package pins `@modelcontextprotocol/sdk` ^1.29.0 with `server.tool()`. Upgrading to SDK v2 may require `registerTool()` — see ARCHITECTURE.md.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Start MCP server (stdio) |
| `npm run inspect` | MCP Inspector |
| `npm run dev` | `node --watch mcp/server.js` |

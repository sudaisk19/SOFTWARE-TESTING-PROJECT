# Jira Integration

## Authentication (Basic Auth)

Jira Cloud uses **HTTP Basic Auth** with your Atlassian **email** and an **API token** (not your account password).

1. Create token: [https://id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
2. Encode credentials:

```js
Buffer.from(`${email}:${apiToken}`).toString('base64')
// Header: Authorization: Basic <encoded>
```

Set in `orangehrm-mcp/.env`:

```env
JIRA_URL=https://your-site.atlassian.net
JIRA_EMAIL=you@example.com
JIRA_API_TOKEN=your_token_here
JIRA_PROJECT_KEY=SCRUM
```

**Do not commit** `.env` or put the token in `.cursor/mcp.json`.

## API base path

All calls use: `{JIRA_URL}/rest/api/3/...`

Implemented in `mcp/tools/jiraTools.js` via native `fetch`.

## Atlassian Document Format (ADF)

Jira Cloud v3 issue **descriptions** must be ADF JSON, not markdown:

```json
{
  "type": "doc",
  "version": 1,
  "content": [
    {
      "type": "paragraph",
      "content": [{ "type": "text", "text": "Summary line" }]
    },
    {
      "type": "codeBlock",
      "attrs": { "language": "text" },
      "content": [{ "type": "text", "text": "stack trace..." }]
    }
  ]
}
```

`create_bug` builds this from Playwright failure text.

## JQL (duplicate detection)

Example used before creating issues:

```text
project = "SCRUM"
AND labels = "automated-test"
AND summary ~ "TC011"
AND status != Done
```

- `summary ~` — contains TC id (tighter than `text ~` to reduce false positives)
- Labels: `automated-test`, `orangehrm`, `playwright`, plus `tc011`

## Issue creation

`POST /rest/api/3/issue` with fields:

- `project.key`, `issuetype.name` = `Bug`, `summary`, `description` (ADF), `priority`, `labels`

If your project uses **Task** instead of **Bug**, change `issueType` in `mcp/config.js`.

## Transitions

`update_bug_status` flow:

1. `GET /rest/api/3/issue/{key}/transitions`
2. Find transition where `to.name` matches requested status
3. `POST /rest/api/3/issue/{key}/transitions` with `{ transition: { id } }`

Status names are **site-specific** (e.g. "In Progress", "Done").

## Finding your project key

Jira → Project settings → Details → **Key** (e.g. `SCRUM`, `QA`).

## Free tier

Atlassian Free supports REST API, issues, and transitions within limits. Automated filing works; rate limits apply on heavy `auto_file_bugs` runs.

## Comments

`link_tc_to_issue` uses `POST /rest/api/3/issue/{key}/comment` with ADF body.

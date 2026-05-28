/**
 * jiraTools.js — Jira REST API v3 integration
 *
 * HOW JIRA BASIC AUTH WORKS:
 * Jira Cloud REST API uses HTTP Basic Authentication.
 * Authorization: Basic base64(email:api_token)
 *
 * HOW ATLASSIAN DOCUMENT FORMAT (ADF) WORKS:
 * Jira Cloud API v3 requires description in ADF JSON, not plain markdown.
 *
 * HOW JQL WORKS:
 * Example: project = SCRUM AND labels = automated-test AND text ~ "TC011" AND status != Done
 */

import { JIRA } from '../config.js';
import { getErrorTextForJira } from './failureTools.js';

/**
 * @returns {string|null}
 */
function validateJiraConfig() {
  if (!JIRA.baseUrl) return 'JIRA_URL is not configured.';
  if (!JIRA.token) return 'JIRA_API_TOKEN is not configured.';
  if (!JIRA.email) return 'JIRA_EMAIL is not configured.';
  if (!JIRA.projectKey) return 'JIRA_PROJECT_KEY is not configured.';
  return null;
}

/**
 * @param {string} apiPath - e.g. "/search?jql=..."
 * @param {object} [options]
 * @returns {Promise<{ ok: boolean, status: number, data?: object, error?: string }>}
 */
async function jiraFetch(apiPath, options = {}) {
  const configErr = validateJiraConfig();
  if (configErr) return { ok: false, status: 0, error: configErr };

  const url = `${JIRA.baseUrl.replace(/\/$/, '')}/rest/api/3${apiPath}`;
  const auth = Buffer.from(`${JIRA.email}:${JIRA.token}`).toString('base64');

  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }

    if (!res.ok) {
      const msg = data.errorMessages?.join('; ') || data.message || text.slice(0, 300);
      return { ok: false, status: res.status, error: `Jira ${res.status}: ${msg}` };
    }

    return { ok: true, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 0, error: `Jira request failed: ${e.message}` };
  }
}

/**
 * @param {string} text
 * @returns {object}
 */
function buildAdfParagraph(text) {
  return {
    type: 'paragraph',
    content: [{ type: 'text', text: String(text).slice(0, 32000) }],
  };
}

/**
 * @param {string} text
 * @returns {object}
 */
function buildAdfCodeBlock(text) {
  return {
    type: 'codeBlock',
    attrs: { language: 'text' },
    content: [{ type: 'text', text: String(text).slice(0, 32000) }],
  };
}

/**
 * @param {string} tcId
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function checkDuplicateBug(tcId) {
  const id = tcId.toUpperCase();
  const jql = encodeURIComponent(
    `project = "${JIRA.projectKey}" AND labels = "automated-test" AND summary ~ "${id}" AND status != Done`
  );

  const res = await jiraFetch(`/search?jql=${jql}&maxResults=5&fields=summary,status`);
  if (!res.ok) {
    return { content: [{ type: 'text', text: res.error }] };
  }

  const issues = res.data.issues || [];
  if (!issues.length) {
    return { content: [{ type: 'text', text: `No duplicate found for ${id}. Safe to create a new bug.` }] };
  }

  const lines = [`Duplicate candidate(s) for ${id}:\n`];
  for (const issue of issues) {
    lines.push(`  ${issue.key}: ${issue.fields.status.name} — ${issue.fields.summary}`);
  }
  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * Find existing issue key for duplicate check (internal).
 * @param {string} tcId
 * @returns {Promise<string|null>}
 */
async function findExistingIssueKey(tcId) {
  const id = tcId.toUpperCase();
  const jql = encodeURIComponent(
    `project = "${JIRA.projectKey}" AND labels = "automated-test" AND summary ~ "${id}" AND status != Done`
  );
  const res = await jiraFetch(`/search?jql=${jql}&maxResults=1&fields=key`);
  if (!res.ok || !res.data.issues?.length) return null;
  return res.data.issues[0].key;
}

/**
 * @param {object} args
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function createBug({ tcId, summary, priority, assignee }) {
  const id = tcId.toUpperCase();
  const configErr = validateJiraConfig();
  if (configErr) {
    return { content: [{ type: 'text', text: configErr }] };
  }

  const existing = await findExistingIssueKey(id);
  if (existing) {
    return {
      content: [{
        type: 'text',
        text: `Duplicate skipped. Existing issue: ${existing}\nURL: ${JIRA.baseUrl}/browse/${existing}`,
      }],
    };
  }

  const errorText = getErrorTextForJira(id);
  const bugSummary = summary || `[${id}] Playwright test failure — OrangeHRM E2E`;
  const prio = priority || JIRA.priority;

  const description = {
    type: 'doc',
    version: 1,
    content: [
      buildAdfParagraph(`Automated bug from OrangeHRM MCP for test case ${id}.`),
      buildAdfParagraph('Failure details:'),
      buildAdfCodeBlock(errorText),
    ],
  };

  const fields = {
    project: { key: JIRA.projectKey },
    summary: bugSummary,
    issuetype: { name: JIRA.issueType },
    description,
    labels: [...JIRA.labels, id.toLowerCase()],
    priority: { name: prio },
  };

  if (assignee) {
    fields.assignee = { accountId: assignee };
  }

  const res = await jiraFetch('/issue', { method: 'POST', body: { fields } });
  if (!res.ok) {
    return { content: [{ type: 'text', text: res.error }] };
  }

  const key = res.data.key;
  return {
    content: [{
      type: 'text',
      text: `Created bug ${key}\nURL: ${JIRA.baseUrl}/browse/${key}\nSummary: ${bugSummary}`,
    }],
  };
}

/**
 * @param {string} [module]
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function getOpenBugs(module) {
  let jql = `project = "${JIRA.projectKey}" AND labels = "automated-test" AND status != Done`;
  if (module) {
    jql += ` AND labels = "${module.toLowerCase()}"`;
  }
  const res = await jiraFetch(
    `/search?jql=${encodeURIComponent(jql)}&maxResults=25&fields=summary,status,priority`
  );

  if (!res.ok) {
    return { content: [{ type: 'text', text: res.error }] };
  }

  const issues = res.data.issues || [];
  if (!issues.length) {
    return { content: [{ type: 'text', text: 'No open automated-test bugs found.' }] };
  }

  const lines = [`Open automated-test bugs (${issues.length}):\n`];
  for (const issue of issues) {
    const p = issue.fields.priority?.name || '—';
    lines.push(`  ${issue.key} [${issue.fields.status.name}] (${p}) — ${issue.fields.summary}`);
  }
  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

/**
 * @param {object} args
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function updateBugStatus({ issueKey, status }) {
  const transitionsRes = await jiraFetch(`/issue/${issueKey}/transitions`);
  if (!transitionsRes.ok) {
    return { content: [{ type: 'text', text: transitionsRes.error }] };
  }

  const transitions = transitionsRes.data.transitions || [];
  const match = transitions.find(
    (t) =>
      t.name?.toLowerCase() === status.toLowerCase() ||
      t.to?.name?.toLowerCase() === status.toLowerCase()
  );

  if (!match) {
    const available = transitions.map((t) => t.to?.name || t.name).join(', ');
    return {
      content: [{
        type: 'text',
        text: `No transition to "${status}" for ${issueKey}. Available: ${available || 'none'}`,
      }],
    };
  }

  const postRes = await jiraFetch(`/issue/${issueKey}/transitions`, {
    method: 'POST',
    body: { transition: { id: match.id } },
  });

  if (!postRes.ok) {
    return { content: [{ type: 'text', text: postRes.error }] };
  }

  return {
    content: [{
      type: 'text',
      text: `${issueKey} transitioned to "${match.to?.name || status}".`,
    }],
  };
}

/**
 * @param {object} args
 * @returns {Promise<{ content: Array<{ type: string, text: string }> }>}
 */
export async function linkTcToIssue({ tcId, issueKey }) {
  const id = tcId.toUpperCase();
  const body = {
    body: {
      type: 'doc',
      version: 1,
      content: [
        buildAdfParagraph(`Linked Playwright test case ${id} via OrangeHRM MCP.`),
        buildAdfParagraph(`Test definition: see testcases.md in the Playwright project.`),
      ],
    },
  };

  const res = await jiraFetch(`/issue/${issueKey}/comment`, { method: 'POST', body });
  if (!res.ok) {
    return { content: [{ type: 'text', text: res.error }] };
  }

  return {
    content: [{
      type: 'text',
      text: `Added comment linking ${id} to ${issueKey}.\nURL: ${JIRA.baseUrl}/browse/${issueKey}`,
    }],
  };
}

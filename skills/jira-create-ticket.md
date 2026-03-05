# Skill: Create a Jira Ticket

## When to use
Use this skill whenever you need to file a new Jira issue through the TeamFlow MCP server. The server enforces a fixed project and an allowed list of issue types — both are set by the server operator via environment variables, so no project key or type validation is needed from your side.

## Tool
`jira_create_ticket`

## Required fields

| Field | Type | Notes |
|---|---|---|
| `summary` | string | Concise one-line title for the issue (max 255 chars) |
| `issueType` | enum | One of the allowed types exposed by the server |

## Optional fields

| Field | Type | Notes |
|---|---|---|
| `description` | string | Full detail of the issue in plain text |
| `priority` | enum | `Highest`, `High`, `Medium`, `Low`, or `Lowest` |
| `labels` | string[] | Array of label strings to attach |
| `assigneeAccountId` | string | Atlassian account ID (not email) of the assignee |

## Workflow

1. Gather the necessary information from the user or context.
2. Call `jira_create_ticket` with at minimum `summary` and `issueType`.
3. The tool returns `{ success, message, issue }` — extract `issue.key` and `issue.url` to confirm creation.
4. If the issue type is rejected, the server will return an error listing the allowed types. Ask the user to choose one of those.

## Example call

```json
{
  "summary": "Login page crashes on Safari 17",
  "issueType": "Bug",
  "description": "When a user visits /login on Safari 17.x, the page throws a JS runtime error and goes blank. Reproducible 100% of the time.",
  "priority": "High",
  "labels": ["safari", "login", "regression"]
}
```

## Example response (success)

```json
{
  "success": true,
  "message": "Created TEAM-84",
  "issue": {
    "key": "TEAM-84",
    "summary": "Login page crashes on Safari 17",
    "status": "To Do",
    "issueType": "Bug",
    "url": "https://yoursite.atlassian.net/browse/TEAM-84"
  }
}
```

## Tips
- To find an assignee account ID, look it up in Jira's user search or from a previous `jira_get_ticket` response.
- Labels must already exist in Jira or they will be created automatically (Jira creates new labels on assignment).
- If the user does not specify a priority, omit the field — Jira will apply the project default.

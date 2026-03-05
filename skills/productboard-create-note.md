# Skill: Create a ProductBoard Note

## When to use
Use this skill to capture customer feedback, feature requests, user observations, or support insights as notes in ProductBoard. All notes created through this server are automatically grouped under the configured source (set by `PRODUCTBOARD_NOTE_SOURCE_NAME` in the server config), so no source management is needed from your side.

## Tool
`pb_create_note`

## Required fields

| Field | Type | Notes |
|---|---|---|
| `title` | string | Concise summary of the feedback or observation (max 255 chars) |
| `content` | string | Full body of the note in plain text |

## Optional fields

| Field | Type | Notes |
|---|---|---|
| `tags` | string[] | Tags for categorisation, e.g. `["mobile", "checkout"]` |
| `customerEmail` | string | Email of the customer this note is attributed to |
| `displayUrl` | string | URL that appears as a link on the note (e.g. a Jira ticket, Slack link, or support ticket) |

## Workflow

1. Identify the feedback to capture — from a user interview, support ticket, sales call, or any source.
2. Summarise it into a `title` (what the user wants) and `content` (what they said, context, impact).
3. Call `pb_create_note` with the fields.
4. The tool returns `{ success, message, note }` — share the note ID or confirm creation to the user.

## Example call — customer feedback from a support ticket

```json
{
  "title": "Users cannot export reports to CSV on the mobile app",
  "content": "Three enterprise customers (Acme, Globex, Initech) reported this week that the CSV export button on the Reports screen is missing entirely on iOS 17+. They are currently using workarounds via desktop. This affects ~120 users across these accounts.",
  "tags": ["mobile", "export", "enterprise", "ios"],
  "customerEmail": "john.smith@acme.com",
  "displayUrl": "https://yoursite.atlassian.net/browse/TEAM-84"
}
```

## Example response

```json
{
  "success": true,
  "message": "Note created under source \"TeamFlow\"",
  "note": {
    "id": "note-abc123",
    "title": "Users cannot export reports to CSV on the mobile app",
    "source": { "origin": "TeamFlow" },
    "tags": ["mobile", "export", "enterprise", "ios"],
    "customer": { "email": "john.smith@acme.com" },
    "createdAt": "2026-03-05T10:22:00Z"
  }
}
```

## Listing and browsing notes

Use `pb_list_notes` to retrieve existing notes grouped under the configured source:

```json
{
  "pageLimit": 20
}
```

Use `pb_get_features` to browse the product backlog and understand which features already exist — useful for writing notes that reference known feature areas:

```json
{
  "pageLimit": 20
}
```

## Tips
- A good note title describes the user need or pain, not the solution.
- Use `displayUrl` to link back to the originating artifact (support ticket, Jira issue, Slack message permalink).
- If you have multiple pieces of feedback from the same customer, create one note per distinct topic rather than combining them — this gives ProductBoard better signal for prioritisation.
- Tags should reflect product areas, platforms, or customer segments for effective filtering later.

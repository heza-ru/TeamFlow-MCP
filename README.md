# TeamFlow MCP

A Model Context Protocol (MCP) server that connects AI clients to Jira, Confluence, and ProductBoard over HTTP. It enforces a specific Jira project and issue type allow-list at the server level, and scopes all ProductBoard notes to a configured source group.

Built on [`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk) v1.27.1 with the Streamable HTTP transport.

---

## What it does

- **Jira** — Create tickets restricted to one configured project and a defined set of issue types. Retrieve and search tickets.
- **Confluence** — Search pages using CQL, retrieve page content by ID, list accessible spaces.
- **ProductBoard** — Create notes grouped under a configured source name. List notes and browse features.

---

## Prerequisites

- Node.js 20 or later
- An Atlassian Cloud site with Jira and Confluence
- An Atlassian API token ([generate here](https://id.atlassian.com/manage-profile/security/api-tokens))
- A ProductBoard API token (Settings > Integrations > API Tokens)

---

## Setup

### Local development

```bash
git clone https://github.com/heza-ru/TeamFlow-MCP.git
cd TeamFlow-MCP
npm install
cp .env.example .env
# Edit .env and fill in all values
npm run dev
```

`npm run dev` uses `tsx watch` for hot reload. The server starts on port `3000` by default.

### Production build

```bash
npm run build
npm start
```

`NODE_ENV=production` is set automatically by the `start` script, so dotenv is skipped and the platform's injected environment variables are used directly.

---

## Environment Variables

All variables are required unless marked optional.

| Variable | Description |
|---|---|
| `JIRA_BASE_URL` | Atlassian site URL, e.g. `https://yoursite.atlassian.net` |
| `JIRA_EMAIL` | Email of the Atlassian account |
| `JIRA_API_TOKEN` | Atlassian API token |
| `JIRA_PROJECT_KEY` | Jira project key to restrict ticket creation to, e.g. `TEAM` |
| `JIRA_ALLOWED_ISSUE_TYPES` | Comma-separated list of allowed issue types, e.g. `Story,Bug,Task` |
| `PRODUCTBOARD_API_TOKEN` | ProductBoard API token |
| `PRODUCTBOARD_NOTE_SOURCE_NAME` | Source name for all notes created by this server, e.g. `TeamFlow` |
| `PORT` | HTTP port (optional, default `3000`) |

The Confluence tools use `JIRA_BASE_URL`, `JIRA_EMAIL`, and `JIRA_API_TOKEN` — no separate credentials are needed.

---

## MCP Endpoint

```
POST http://localhost:3000/mcp
```

Health check:

```
GET http://localhost:3000/health
```

---

## Tools Reference

### Jira

| Tool | Description |
|---|---|
| `jira_create_ticket` | Create an issue in the configured project with an allowed issue type |
| `jira_get_ticket` | Retrieve a single issue by key (e.g. `TEAM-42`) |
| `jira_list_tickets` | Search issues in the configured project with optional status, type, assignee, or label filters |

#### `jira_create_ticket` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `summary` | string | yes | Issue title (max 255 chars) |
| `issueType` | enum | yes | Must be one of the configured allowed types |
| `description` | string | no | Plain text body |
| `priority` | enum | no | `Highest`, `High`, `Medium`, `Low`, `Lowest` |
| `labels` | string[] | no | Label strings |
| `assigneeAccountId` | string | no | Atlassian account ID of the assignee |

#### `jira_get_ticket` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `issueKey` | string | yes | e.g. `TEAM-42` |

#### `jira_list_tickets` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `statusFilter` | string | no | e.g. `In Progress` |
| `issueTypeFilter` | string | no | e.g. `Story` |
| `assigneeFilter` | string | no | Email or account ID |
| `labelFilter` | string | no | Label name |
| `maxResults` | number | no | 1–50, default 20 |
| `startAt` | number | no | Pagination offset, default 0 |

---

### Confluence

| Tool | Description |
|---|---|
| `confluence_get_page` | Retrieve full page content by numeric page ID |
| `confluence_search` | Search pages/content using plain text or CQL |
| `confluence_list_spaces` | List accessible Confluence spaces |

#### `confluence_get_page` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `pageId` | string | yes | Numeric page ID from the Confluence URL |

#### `confluence_search` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `query` | string | yes | Plain text or CQL expression |
| `spaceKey` | string | no | Limit to a specific space |
| `contentType` | enum | no | `page`, `blogpost`, `comment`, `attachment` (default `page`) |
| `limit` | number | no | 1–50, default 20 |
| `start` | number | no | Pagination offset, default 0 |

#### `confluence_list_spaces` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `limit` | number | no | 1–50, default 25 |
| `cursor` | string | no | Pagination cursor from previous response |

---

### ProductBoard

| Tool | Description |
|---|---|
| `pb_create_note` | Create a note grouped under the configured source name |
| `pb_list_notes` | List notes from ProductBoard, filtered to the configured source |
| `pb_get_features` | List features (read-only) |

#### `pb_create_note` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | Note summary (max 255 chars) |
| `content` | string | yes | Full note body |
| `tags` | string[] | no | Categorisation tags |
| `customerEmail` | string | no | Attribute the note to a customer by email |
| `displayUrl` | string | no | URL linked from the note title |

#### `pb_list_notes` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `pageLimit` | number | no | 1–100, default 20 |
| `pageCursor` | string | no | Pagination cursor from previous response |

#### `pb_get_features` inputs

| Field | Type | Required | Notes |
|---|---|---|---|
| `pageLimit` | number | no | 1–100, default 20 |
| `pageCursor` | string | no | Pagination cursor from previous response |

---

## Skills

Three skill files are included under `skills/` for use in Cursor, Claude, or any agent platform that supports markdown skill/instruction files:

| File | Purpose |
|---|---|
| `skills/jira-create-ticket.md` | Guidance on creating Jira tickets — input patterns, examples, tips |
| `skills/confluence-retrieve.md` | Patterns for searching and reading Confluence content |
| `skills/productboard-create-note.md` | Guidance on capturing feedback as ProductBoard notes |

To use in Cursor: add these files to your `.cursor/skills/` directory or reference them via project rules.

---

## Deploying to Render.com

A `render.yaml` blueprint is included for one-click deployment.

**Steps:**

1. Push this repository to GitHub.
2. Go to [render.com](https://render.com) → New → Blueprint → connect your repo.
3. Render will detect `render.yaml` and create the service automatically.
4. Set each environment variable in the Render dashboard under your service's **Environment** tab (all are listed in `render.yaml` as `sync: false`, meaning you fill them in after deploy).
5. Click **Manual Deploy** or wait for the automatic deploy to finish.
6. Your MCP endpoint will be at `https://<your-service>.onrender.com/mcp`.

**Important:** Use the **Starter plan ($7/mo)** or higher. The free tier suspends the service after 15 minutes of inactivity, which causes MCP clients to time out mid-session.

Render injects `PORT` automatically — do not set it manually. `NODE_ENV=production` is already set in `render.yaml`.

---

## Connecting an MCP Client

Add the following to your MCP client configuration (e.g. Cursor `mcp.json` or Claude Desktop `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "teamflow": {
      "url": "https://<your-service>.onrender.com/mcp"
    }
  }
}
```

For local development, use `http://localhost:3000/mcp`.

---

## Project Structure

```
src/
  index.ts          Express server and MCP wiring
  config.ts         Zod-validated environment configuration
  clients/
    jira.ts         Jira REST API v3 client
    confluence.ts   Confluence REST API v2 client
    productboard.ts ProductBoard API v1 client
  tools/
    jira.ts         Jira tool definitions and handlers
    confluence.ts   Confluence tool definitions and handlers
    productboard.ts ProductBoard tool definitions and handlers
skills/
  jira-create-ticket.md
  confluence-retrieve.md
  productboard-create-note.md
```

---

## Key Dependencies

| Package | Version | Purpose |
|---|---|---|
| `@modelcontextprotocol/sdk` | 1.27.1 | MCP server, StreamableHTTPServerTransport |
| `express` | 5.2.1 | HTTP server |
| `zod` | 4.3.6 | Schema validation for env and tool inputs |
| `axios` | 1.13.6 | HTTP client for Jira, Confluence, ProductBoard APIs |
| `dotenv` | 17.3.1 | Environment variable loading |

---

## License

MIT

# Skill: Retrieve Data from Confluence

## When to use
Use this skill to look up documentation, specifications, meeting notes, or any content stored in Confluence. You have two tools depending on whether you know the exact page ID or need to search.

## Tools

| Tool | Use when |
|---|---|
| `confluence_search` | You have a topic, keyword, or space and need to find relevant pages |
| `confluence_get_page` | You already have the numeric page ID and want the full content |
| `confluence_list_spaces` | You need to discover available spaces before narrowing a search |

---

## Pattern 1 — Search then retrieve

When the user mentions a topic but not a specific page:

1. Call `confluence_search` with the topic as `query`.
2. Review the returned list of results (title, excerpt, space, URL).
3. If a result looks right, extract its `id`.
4. Call `confluence_get_page` with that `id` to retrieve the full content.
5. Summarise or quote the content back to the user.

### Example search call

```json
{
  "query": "onboarding checklist",
  "contentType": "page",
  "limit": 10
}
```

### Example search response excerpt

```json
{
  "total": 4,
  "results": [
    {
      "id": "557089",
      "title": "New Employee Onboarding Checklist",
      "space": { "key": "HR", "name": "Human Resources" },
      "excerpt": "...complete these steps within your first week...",
      "url": "https://yoursite.atlassian.net/wiki/spaces/HR/pages/557089"
    }
  ]
}
```

### Example page retrieval call

```json
{
  "pageId": "557089"
}
```

---

## Pattern 2 — Search within a specific space

When the user knows the space:

```json
{
  "query": "API rate limits",
  "spaceKey": "ENG",
  "limit": 5
}
```

---

## Pattern 3 — Discover spaces first

When the user doesn't know where content is stored:

1. Call `confluence_list_spaces` to get a list of all accessible spaces.
2. Identify the relevant space key.
3. Pass that key as `spaceKey` to `confluence_search`.

```json
{
  "limit": 25
}
```

---

## Tips
- The `query` field accepts both plain text and full CQL expressions. Plain text is matched against title and body.
- CQL example for advanced use: `space = "ENG" AND title ~ "release" AND lastModified > "2025-01-01"`
- `confluence_get_page` returns the page body as stripped plain text (HTML tags removed).
- Page IDs are numeric strings visible in the Confluence URL: `.../pages/557089/...`

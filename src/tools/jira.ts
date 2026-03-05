import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { config } from "../config.js";
import { createIssue, getIssue, searchIssues } from "../clients/jira.js";
import { toToolError } from "../utils/errors.js";

function formatIssue(issue: Awaited<ReturnType<typeof getIssue>>) {
  const f = issue.fields;
  return {
    key: issue.key,
    id: issue.id,
    summary: f.summary,
    status: f.status.name,
    issueType: f.issuetype.name,
    priority: f.priority?.name ?? null,
    assignee: f.assignee
      ? { name: f.assignee.displayName, email: f.assignee.emailAddress }
      : null,
    reporter: f.reporter
      ? { name: f.reporter.displayName, email: f.reporter.emailAddress }
      : null,
    labels: f.labels ?? [],
    created: f.created,
    updated: f.updated,
    url: `${config.jira.baseUrl}/browse/${issue.key}`,
  };
}

export function registerJiraTools(server: McpServer) {
  const allowedTypesDescription = config.jira.allowedIssueTypes.join(", ");

  server.registerTool(
    "jira_create_ticket",
    {
      title: "Create Jira Ticket",
      description: `Creates a Jira issue in project ${config.jira.projectKey}. Allowed issue types: ${allowedTypesDescription}.`,
      inputSchema: {
        summary: z.string().min(1).max(255).describe("Issue title/summary"),
        issueType: z
          .enum(config.jira.allowedIssueTypes as [string, ...string[]])
          .describe(`Issue type — one of: ${allowedTypesDescription}`),
        description: z
          .string()
          .optional()
          .describe("Detailed description of the issue"),
        priority: z
          .enum(["Highest", "High", "Medium", "Low", "Lowest"])
          .optional()
          .describe("Issue priority"),
        labels: z
          .array(z.string())
          .optional()
          .describe("Labels to attach to the issue"),
        assigneeAccountId: z
          .string()
          .optional()
          .describe("Atlassian account ID of the assignee"),
      },
    },
    async (args) => {
      try {
        const issue = await createIssue({
          summary: args.summary,
          issueType: args.issueType,
          description: args.description,
          priority: args.priority,
          labels: args.labels,
          assigneeAccountId: args.assigneeAccountId,
        });
        const formatted = formatIssue(issue);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { success: true, message: `Created ${issue.key}`, issue: formatted },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        return toToolError(err);
      }
    }
  );

  server.registerTool(
    "jira_get_ticket",
    {
      title: "Get Jira Ticket",
      description: "Retrieves details for a single Jira issue by its key (e.g. TEAM-42).",
      inputSchema: {
        issueKey: z
          .string()
          .regex(/^[A-Z]+-\d+$/, "Must be a valid Jira issue key like TEAM-42")
          .describe("Jira issue key"),
      },
    },
    async (args) => {
      try {
        const issue = await getIssue(args.issueKey);
        return {
          content: [{ type: "text", text: JSON.stringify(formatIssue(issue), null, 2) }],
        };
      } catch (err) {
        return toToolError(err);
      }
    }
  );

  server.registerTool(
    "jira_list_tickets",
    {
      title: "List Jira Tickets",
      description: `Searches Jira issues scoped to project ${config.jira.projectKey}. Provide optional JQL filters (status, issuetype, assignee, etc.) which are AND-ed with the project constraint.`,
      inputSchema: {
        statusFilter: z
          .string()
          .optional()
          .describe('Filter by status, e.g. "In Progress" or "Done"'),
        issueTypeFilter: z
          .string()
          .optional()
          .describe('Filter by issue type, e.g. "Story"'),
        assigneeFilter: z
          .string()
          .optional()
          .describe("Filter by assignee email or account ID"),
        labelFilter: z
          .string()
          .optional()
          .describe("Filter by label"),
        maxResults: z
          .number()
          .int()
          .min(1)
          .max(50)
          .optional()
          .default(20)
          .describe("Maximum number of results to return (1-50)"),
        startAt: z
          .number()
          .int()
          .min(0)
          .optional()
          .default(0)
          .describe("Pagination offset"),
      },
    },
    async (args) => {
      try {
        const clauses: string[] = [`project = "${config.jira.projectKey}"`];
        if (args.statusFilter) clauses.push(`status = "${args.statusFilter}"`);
        if (args.issueTypeFilter) clauses.push(`issuetype = "${args.issueTypeFilter}"`);
        if (args.assigneeFilter) clauses.push(`assignee = "${args.assigneeFilter}"`);
        if (args.labelFilter) clauses.push(`labels = "${args.labelFilter}"`);
        clauses.push("ORDER BY updated DESC");

        const jql = clauses.join(" AND ");
        const result = await searchIssues(jql, args.maxResults, args.startAt);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  total: result.total,
                  returned: result.issues.length,
                  jql,
                  issues: result.issues.map(formatIssue),
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        return toToolError(err);
      }
    }
  );
}

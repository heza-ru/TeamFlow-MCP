import axios from "axios";
import { config } from "../config.js";

const jiraClient = axios.create({
  baseURL: `${config.jira.baseUrl}/rest/api/3`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  auth: {
    username: config.jira.email,
    password: config.jira.apiToken,
  },
});

export interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    description?: unknown;
    status: { name: string };
    issuetype: { name: string };
    priority?: { name: string };
    assignee?: { displayName: string; emailAddress: string } | null;
    reporter?: { displayName: string; emailAddress: string };
    created: string;
    updated: string;
    labels?: string[];
    comment?: {
      total: number;
      comments: Array<{ id: string; body: unknown; author: { displayName: string }; created: string }>;
    };
  };
}

export interface CreateIssuePayload {
  summary: string;
  issueType: string;
  description?: string;
  priority?: string;
  labels?: string[];
  assigneeAccountId?: string;
}

export interface JiraSearchResult {
  total: number;
  issues: JiraIssue[];
}

export async function createIssue(payload: CreateIssuePayload): Promise<JiraIssue> {
  const body: Record<string, unknown> = {
    fields: {
      project: { key: config.jira.projectKey },
      summary: payload.summary,
      issuetype: { name: payload.issueType },
      ...(payload.description && {
        description: {
          type: "doc",
          version: 1,
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: payload.description }],
            },
          ],
        },
      }),
      ...(payload.priority && { priority: { name: payload.priority } }),
      ...(payload.labels?.length && { labels: payload.labels }),
      ...(payload.assigneeAccountId && {
        assignee: { accountId: payload.assigneeAccountId },
      }),
    },
  };

  const response = await jiraClient.post<JiraIssue>("/issue", body);
  return response.data;
}

export async function getIssue(issueKey: string): Promise<JiraIssue> {
  const response = await jiraClient.get<JiraIssue>(
    `/issue/${issueKey}?expand=renderedFields,names,changelog`
  );
  return response.data;
}

export async function searchIssues(
  jql: string,
  maxResults = 20,
  startAt = 0
): Promise<JiraSearchResult> {
  const response = await jiraClient.post<JiraSearchResult>("/search", {
    jql,
    maxResults,
    startAt,
    fields: [
      "summary",
      "status",
      "issuetype",
      "priority",
      "assignee",
      "reporter",
      "created",
      "updated",
      "labels",
    ],
  });
  return response.data;
}

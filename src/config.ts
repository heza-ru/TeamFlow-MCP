import { z } from "zod";

// In production (Render, etc.), env vars are injected by the platform.
// Only load .env in local development.
if (process.env.NODE_ENV !== "production") {
  const { config: dotenvConfig } = await import("dotenv");
  dotenvConfig();
}

const envSchema = z.object({
  // Jira + Confluence (same Atlassian site)
  JIRA_BASE_URL: z
    .string()
    .url()
    .describe("Atlassian site URL, e.g. https://yoursite.atlassian.net"),
  JIRA_EMAIL: z.string().email().describe("Atlassian account email"),
  JIRA_API_TOKEN: z.string().min(1).describe("Atlassian API token"),

  // Jira constraints
  JIRA_PROJECT_KEY: z
    .string()
    .min(1)
    .describe("Jira project key to restrict ticket creation to"),
  JIRA_ALLOWED_ISSUE_TYPES: z
    .string()
    .min(1)
    .describe("Comma-separated list of allowed issue types, e.g. Story,Bug,Task"),

  // ProductBoard
  PRODUCTBOARD_API_TOKEN: z.string().min(1).describe("ProductBoard API token"),
  PRODUCTBOARD_NOTE_SOURCE_NAME: z
    .string()
    .min(1)
    .describe("Source name used to group all notes in ProductBoard"),

  // Server
  PORT: z.coerce.number().int().positive().default(3000),
});

function loadConfig() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const env = result.data;

  return {
    jira: {
      baseUrl: env.JIRA_BASE_URL.replace(/\/$/, ""),
      email: env.JIRA_EMAIL,
      apiToken: env.JIRA_API_TOKEN,
      projectKey: env.JIRA_PROJECT_KEY.toUpperCase(),
      allowedIssueTypes: env.JIRA_ALLOWED_ISSUE_TYPES.split(",").map((t) =>
        t.trim()
      ),
    },
    confluence: {
      baseUrl: env.JIRA_BASE_URL.replace(/\/$/, ""),
      email: env.JIRA_EMAIL,
      apiToken: env.JIRA_API_TOKEN,
    },
    productboard: {
      apiToken: env.PRODUCTBOARD_API_TOKEN,
      noteSourceName: env.PRODUCTBOARD_NOTE_SOURCE_NAME,
    },
    server: {
      port: env.PORT,
    },
  };
}

export const config = loadConfig();
export type Config = typeof config;

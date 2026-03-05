import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { config } from "../config.js";
import { createNote, listNotes, listFeatures } from "../clients/productboard.js";
import { toToolError } from "../utils/errors.js";

export function registerProductBoardTools(server: McpServer) {
  const sourceName = config.productboard.noteSourceName;

  server.registerTool(
    "pb_create_note",
    {
      title: "Create ProductBoard Note",
      description: `Creates a note in ProductBoard grouped under the source "${sourceName}". Use this to capture customer feedback, feature requests, or observations.`,
      inputSchema: {
        title: z
          .string()
          .min(1)
          .max(255)
          .describe("Note title — a concise summary of the feedback or observation"),
        content: z
          .string()
          .min(1)
          .describe("Full body of the note (supports plain text)"),
        tags: z
          .array(z.string().min(1))
          .optional()
          .describe("Tags for categorising the note, e.g. ['onboarding', 'mobile']"),
        customerEmail: z
          .string()
          .email()
          .optional()
          .describe("Email of the customer this note is attributed to"),
        displayUrl: z
          .string()
          .url()
          .optional()
          .describe("URL linked from the note title (e.g. a Jira ticket or Slack thread)"),
      },
    },
    async (args) => {
      try {
        const note = await createNote({
          title: args.title,
          content: args.content,
          tags: args.tags,
          customerEmail: args.customerEmail,
          displayUrl: args.displayUrl,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  success: true,
                  message: `Note created under source "${sourceName}"`,
                  note: {
                    id: note.id,
                    title: note.title,
                    source: note.source,
                    tags: note.tags,
                    customer: note.customer ?? null,
                    createdAt: note.createdAt,
                  },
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

  server.registerTool(
    "pb_list_notes",
    {
      title: "List ProductBoard Notes",
      description: `Lists notes from ProductBoard. Results include all notes; filter by the configured source "${sourceName}" is applied automatically on the source field.`,
      inputSchema: {
        pageLimit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .default(20)
          .describe("Number of notes per page (1-100)"),
        pageCursor: z
          .string()
          .optional()
          .describe("Pagination cursor from a previous response"),
      },
    },
    async (args) => {
      try {
        const result = await listNotes(args.pageLimit, args.pageCursor);
        const filtered = result.data.filter((n) => n.source?.origin === sourceName);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  total: result.totalResults,
                  returnedFromSource: filtered.length,
                  hasMore: !!result.nextCursor,
                  nextCursor: result.nextCursor ?? null,
                  source: sourceName,
                  notes: filtered.map((n) => ({
                    id: n.id,
                    title: n.title,
                    tags: n.tags,
                    customer: n.customer ?? null,
                    source: n.source,
                    displayUrl: n.displayUrl ?? null,
                    createdAt: n.createdAt,
                    updatedAt: n.updatedAt,
                  })),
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

  server.registerTool(
    "pb_get_features",
    {
      title: "Get ProductBoard Features",
      description:
        "Lists features from ProductBoard. Use this to understand the product backlog and link notes to existing features.",
      inputSchema: {
        pageLimit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .default(20)
          .describe("Number of features per page (1-100)"),
        pageCursor: z
          .string()
          .optional()
          .describe("Pagination cursor from a previous response"),
      },
    },
    async (args) => {
      try {
        const result = await listFeatures(args.pageLimit, args.pageCursor);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  total: result.totalResults,
                  returned: result.data.length,
                  hasMore: !!result.nextCursor,
                  nextCursor: result.nextCursor ?? null,
                  features: result.data.map((f) => ({
                    id: f.id,
                    name: f.name,
                    description: f.description ?? null,
                    status: f.status.name,
                    parent: f.parent ?? null,
                    timeframe: f.timeframe ?? null,
                    createdAt: f.createdAt,
                    updatedAt: f.updatedAt,
                  })),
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

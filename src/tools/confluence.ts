import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { config } from "../config.js";
import { getPage, searchContent, listSpaces } from "../clients/confluence.js";
import { toToolError } from "../utils/errors.js";

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function registerConfluenceTools(server: McpServer) {
  server.registerTool(
    "confluence_get_page",
    {
      title: "Get Confluence Page",
      description:
        "Retrieves the full content of a Confluence page by its numeric page ID.",
      inputSchema: {
        pageId: z
          .string()
          .regex(/^\d+$/, "Must be a numeric Confluence page ID")
          .describe("Numeric Confluence page ID"),
      },
    },
    async (args) => {
      try {
        const page = await getPage(args.pageId);
        const bodyContent = page.body?.storage?.value
          ? stripHtml(page.body.storage.value)
          : "No body content available";
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  id: page.id,
                  title: page.title,
                  status: page.status,
                  spaceId: page.spaceId,
                  version: page.version.number,
                  lastModified: page.version.createdAt,
                  content: bodyContent,
                  url: `${config.confluence.baseUrl}/wiki${page._links.webui}`,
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
    "confluence_search",
    {
      title: "Search Confluence",
      description:
        "Searches Confluence using CQL (Confluence Query Language). Returns matching pages with title, excerpt, space, and URL.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe(
            'Search query. Can be plain text (searches title and body) or a CQL expression, e.g. \'space = "MYSPACE" AND title ~ "roadmap"\''
          ),
        spaceKey: z
          .string()
          .optional()
          .describe("Limit search to a specific space key"),
        contentType: z
          .enum(["page", "blogpost", "comment", "attachment"])
          .optional()
          .default("page")
          .describe("Content type to search (default: page)"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .optional()
          .default(20)
          .describe("Maximum number of results to return (1-50)"),
        start: z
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
        let cql = args.query;

        if (!cql.includes(" AND ") && !cql.includes(" OR ") && !cql.includes("=")) {
          const parts: string[] = [`text ~ "${cql}" OR title ~ "${cql}"`];
          if (args.spaceKey) parts.push(`space = "${args.spaceKey}"`);
          parts.push(`type = "${args.contentType ?? "page"}"`);
          cql = parts.join(" AND ") + " ORDER BY lastModified DESC";
        } else {
          if (args.spaceKey && !cql.includes("space =")) {
            cql = `${cql} AND space = "${args.spaceKey}"`;
          }
        }

        const result = await searchContent(cql, args.limit, args.start);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  total: result.totalSize,
                  returned: result.results.length,
                  cql,
                  results: result.results.map((r) => ({
                    id: r.content.id,
                    title: r.title,
                    type: r.content.type,
                    space: r.space,
                    excerpt: r.excerpt,
                    lastModified: r.lastModified,
                    url: r.url,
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
    "confluence_list_spaces",
    {
      title: "List Confluence Spaces",
      description:
        "Lists all accessible Confluence spaces. Returns space key, name, type, and URL.",
      inputSchema: {
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .optional()
          .default(25)
          .describe("Maximum number of spaces to return (1-50)"),
        cursor: z
          .string()
          .optional()
          .describe("Pagination cursor from a previous response"),
      },
    },
    async (args) => {
      try {
        const result = await listSpaces(args.limit, args.cursor);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  returned: result.results.length,
                  hasMore: !!result._links.next,
                  spaces: result.results.map((s) => ({
                    id: s.id,
                    key: s.key,
                    name: s.name,
                    type: s.type,
                    status: s.status,
                    url: `${config.confluence.baseUrl}/wiki${s._links.webui}`,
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

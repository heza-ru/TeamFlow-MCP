import express from "express";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { config } from "./config.js";
import { registerJiraTools } from "./tools/jira.js";
import { registerConfluenceTools } from "./tools/confluence.js";
import { registerProductBoardTools } from "./tools/productboard.js";

function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "teamflow-mcp",
    version: "1.0.0",
  });
  registerJiraTools(server);
  registerConfluenceTools(server);
  registerProductBoardTools(server);
  return server;
}

async function handleMcpRequest(
  req: express.Request,
  res: express.Response
): Promise<void> {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  const server = createMcpServer();

  res.on("close", () => {
    transport.close().catch(() => {});
    server.close().catch(() => {});
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

async function main() {
  const mcpApp = createMcpExpressApp({ host: "0.0.0.0" });

  mcpApp.use(express.json({ limit: "1mb" }));

  // Route all MCP traffic — POST for requests, GET for SSE streams, DELETE for session close.
  // The transport handles each method internally; stateless mode means no persistent sessions.
  mcpApp.post("/mcp", handleMcpRequest);
  mcpApp.get("/mcp", handleMcpRequest);
  mcpApp.delete("/mcp", handleMcpRequest);

  mcpApp.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      server: "teamflow-mcp",
      version: "1.0.0",
      uptime: Math.floor(process.uptime()),
      constraints: {
        jiraProject: config.jira.projectKey,
        jiraAllowedIssueTypes: config.jira.allowedIssueTypes,
        productboardNoteSource: config.productboard.noteSourceName,
      },
    });
  });

  const httpServer = mcpApp.listen(config.server.port, "0.0.0.0", () => {
    console.log(`[teamflow-mcp] Server running on port ${config.server.port}`);
    console.log(`[teamflow-mcp] MCP endpoint : http://0.0.0.0:${config.server.port}/mcp`);
    console.log(`[teamflow-mcp] Health check : http://0.0.0.0:${config.server.port}/health`);
    console.log(`[teamflow-mcp] Jira project : ${config.jira.projectKey}`);
    console.log(`[teamflow-mcp] Issue types  : ${config.jira.allowedIssueTypes.join(", ")}`);
    console.log(`[teamflow-mcp] PB source    : ${config.productboard.noteSourceName}`);
  });

  // Render (and other PaaS) send SIGTERM before stopping the container.
  // Give in-flight requests up to 10 s to complete before forcefully exiting.
  function shutdown(signal: string) {
    console.log(`[teamflow-mcp] ${signal} received, shutting down...`);
    httpServer.close(() => {
      console.log("[teamflow-mcp] HTTP server closed.");
      process.exit(0);
    });
    setTimeout(() => {
      console.error("[teamflow-mcp] Forced shutdown after timeout.");
      process.exit(1);
    }, 10_000).unref();
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err: unknown) => {
  console.error("[teamflow-mcp] Fatal error:", err instanceof Error ? err.message : err);
  process.exit(1);
});

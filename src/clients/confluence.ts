import axios from "axios";
import { config } from "../config.js";

const confluenceClient = axios.create({
  baseURL: `${config.confluence.baseUrl}/wiki/api/v2`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  auth: {
    username: config.confluence.email,
    password: config.confluence.apiToken,
  },
});

export interface ConfluencePage {
  id: string;
  title: string;
  status: string;
  spaceId: string;
  parentId?: string;
  version: { number: number; createdAt: string };
  body?: {
    storage?: { value: string; representation: string };
    atlas_doc_format?: { value: string; representation: string };
  };
  _links: { webui: string };
}

export interface ConfluenceSpace {
  id: string;
  key: string;
  name: string;
  type: string;
  status: string;
  _links: { webui: string };
}

export interface ConfluenceSearchResult {
  results: Array<{
    content: { id: string; type: string; title: string };
    title: string;
    excerpt: string;
    url: string;
    lastModified: string;
    space: { key: string; name: string };
  }>;
  totalSize: number;
  _links: { next?: string };
}

export async function getPage(pageId: string): Promise<ConfluencePage> {
  const response = await confluenceClient.get<ConfluencePage>(
    `/pages/${pageId}?body-format=storage`
  );
  return response.data;
}

export async function searchContent(
  cql: string,
  limit = 20,
  start = 0
): Promise<ConfluenceSearchResult> {
  const v1Client = axios.create({
    baseURL: `${config.confluence.baseUrl}/wiki/rest/api`,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    auth: {
      username: config.confluence.email,
      password: config.confluence.apiToken,
    },
  });

  const response = await v1Client.get<ConfluenceSearchResult>("/search", {
    params: { cql, limit, start, expand: "space" },
  });
  return response.data;
}

export async function listSpaces(
  limit = 25,
  cursor?: string
): Promise<{ results: ConfluenceSpace[]; _links: { next?: string } }> {
  const params: Record<string, unknown> = { limit, status: "current" };
  if (cursor) params.cursor = cursor;

  const response = await confluenceClient.get<{
    results: ConfluenceSpace[];
    _links: { next?: string };
  }>("/spaces", { params });
  return response.data;
}

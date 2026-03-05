import axios from "axios";
import { config } from "../config.js";

const pbClient = axios.create({
  baseURL: "https://api.productboard.com",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${config.productboard.apiToken}`,
    "X-Version": "1",
  },
});

export interface ProductBoardNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  source: { origin: string; record_id?: string };
  displayUrl?: string;
  customer?: { email?: string };
  createdAt: string;
  updatedAt: string;
}

export interface ProductBoardFeature {
  id: string;
  name: string;
  description?: string;
  status: { name: string };
  parent?: { id: string; name: string };
  timeframe?: { startDate?: string; endDate?: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateNotePayload {
  title: string;
  content: string;
  tags?: string[];
  customerEmail?: string;
  displayUrl?: string;
}

export interface NoteListResponse {
  data: ProductBoardNote[];
  totalResults: number;
  pageLimit: number;
  nextCursor?: string;
}

export interface FeatureListResponse {
  data: ProductBoardFeature[];
  totalResults: number;
  pageLimit: number;
  nextCursor?: string;
}

export async function createNote(payload: CreateNotePayload): Promise<ProductBoardNote> {
  const body: Record<string, unknown> = {
    title: payload.title,
    content: payload.content,
    source: { origin: config.productboard.noteSourceName },
    ...(payload.tags?.length && { tags: payload.tags }),
    ...(payload.displayUrl && { displayUrl: payload.displayUrl }),
    ...(payload.customerEmail && {
      customer: { email: payload.customerEmail },
    }),
  };

  const response = await pbClient.post<{ data: ProductBoardNote }>("/notes", body);
  return response.data.data;
}

export async function listNotes(
  pageLimit = 20,
  pageCursor?: string
): Promise<NoteListResponse> {
  const params: Record<string, unknown> = { pageLimit };
  if (pageCursor) params.pageCursor = pageCursor;

  const response = await pbClient.get<NoteListResponse>("/notes", { params });
  return response.data;
}

export async function listFeatures(
  pageLimit = 20,
  pageCursor?: string
): Promise<FeatureListResponse> {
  const params: Record<string, unknown> = { pageLimit };
  if (pageCursor) params.pageCursor = pageCursor;

  const response = await pbClient.get<FeatureListResponse>("/features", { params });
  return response.data;
}

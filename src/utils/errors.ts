import { isAxiosError } from "axios";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export function toToolError(err: unknown): CallToolResult {
  let message: string;

  if (isAxiosError(err)) {
    const status = err.response?.status;
    const data = err.response?.data as Record<string, unknown> | undefined;

    const errorMessages = data?.errorMessages as string[] | undefined;
    const errors = data?.errors as Record<string, string> | undefined;

    const apiMessage =
      errorMessages?.[0] ??
      (data?.message as string | undefined) ??
      (data?.error as string | undefined) ??
      (errors ? Object.entries(errors).map(([k, v]) => `${k}: ${v}`).join(", ") : undefined);

    message = apiMessage
      ? `API error ${status}: ${apiMessage}`
      : `API error ${status}: ${err.message}`;
  } else if (err instanceof Error) {
    message = err.message;
  } else {
    message = String(err);
  }

  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

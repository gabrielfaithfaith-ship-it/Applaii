import type { ZodType } from "zod";
import { apiError, type ApiErrorCode } from "@/lib/api-response";
import { isSameOriginRequest } from "@/lib/api-origin";
import { isAiConfigured } from "@/lib/ai/openai";
import { isSessionStoreConfigured } from "./store";

export function rejectCrossOrigin(request: Request) {
  if (isSameOriginRequest(request)) return null;
  return apiError(403, "forbidden", "Requests must come from this site.");
}

export function rejectMissingSessionStore() {
  if (isSessionStoreConfigured()) return null;
  return apiError(
    503,
    "unconfigured",
    "Temporary session storage is not configured. Connect a Redis store in the server environment to use the tools.",
  );
}

export function rejectMissingAiConfig() {
  if (isAiConfigured()) return null;
  const cloudflareToken = Boolean(process.env.CLOUDFLARE_API_TOKEN?.trim());
  const cloudflareAccount = Boolean(process.env.CLOUDFLARE_ACCOUNT_ID?.trim());
  if (cloudflareToken !== cloudflareAccount) {
    return apiError(
      503,
      "unconfigured",
      "Cloudflare Workers AI needs both CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.",
    );
  }
  return apiError(
    503,
    "unconfigured",
    "AI analysis is not configured yet. Add a provider key (OPENAI_API_KEY, GEMINI_API_KEY, CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID, or GROQ_API_KEY) to the server environment to use the tools.",
  );
}

export async function readJson<T>(request: Request, schema: ZodType<T>) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { error: apiError(400, "invalid_input", "Send a valid JSON request.") } as const;
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: apiError(
        400,
        "invalid_input",
        parsed.error.issues[0]?.message ?? "Check the information you entered.",
      ),
    } as const;
  }
  return { data: parsed.data } as const;
}

export function errorResponse(code: ApiErrorCode, message: string, status: number) {
  return apiError(status, code, message);
}

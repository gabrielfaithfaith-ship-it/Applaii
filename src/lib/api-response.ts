import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "unconfigured"
  | "unauthenticated"
  | "invalid_input"
  | "not_found"
  | "forbidden"
  | "limit_reached"
  | "not_implemented"
  | "internal_error";

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: unknown,
) {
  return NextResponse.json(
    { error: { code, message, details: details ?? null } },
    { status },
  );
}

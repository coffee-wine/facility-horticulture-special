import { NextResponse } from "next/server";
import { ApiResponse, ApiError, Issue, Level } from "./types";

export function jsonResponse(data: unknown, init?: ResponseInit): NextResponse {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new NextResponse(JSON.stringify(data), {
    ...init,
    headers,
  });
}

export function successResponse<T>(
  score: number,
  level: Level,
  summary: string,
  issues: Issue[],
  teacher_review_required: boolean,
  review_reason: string,
  data: T,
): ApiResponse<T> {
  return {
    score,
    level,
    summary,
    issues,
    teacher_review_required,
    review_reason,
    data,
  };
}

export function errorResponse(
  code: string,
  message: string,
  details?: Record<string, unknown>,
): ApiError {
  const body: ApiError = {
    error: { code, message },
  };
  if (details) {
    body.error.details = details;
  }
  return body;
}

export function invalidInputError(field: string): ApiError {
  return errorResponse("INVALID_INPUT", `缺少必填字段 ${field}`, { field });
}

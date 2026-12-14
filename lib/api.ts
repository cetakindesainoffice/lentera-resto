import { NextResponse } from "next/server";
import { CartError } from "./pricing";

export function ok<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  return NextResponse.json(meta ? { data, meta } : { data }, { status });
}

export function fail(
  code: string,
  message: string,
  status = 400,
  details?: { field: string; issue: string }[],
) {
  return NextResponse.json(
    { error: { code, message, ...(details ? { details } : {}) } },
    { status },
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof CartError) {
    return fail("VALIDATION_ERROR", error.message, 400, error.field
      ? [{ field: error.field, issue: error.message }]
      : undefined);
  }
  console.error(error);
  return fail("INTERNAL_ERROR", "Terjadi kesalahan pada server", 500);
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new CartError("Body JSON tidak valid");
  }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

import { NextResponse } from "next/server";
import type { DbType } from "@/types/business";

export function isDbType(value: unknown): value is DbType {
  return value === "manual" || value === "integrated";
}

export function apiError(
  error: string,
  opts?: {
    status?: number;
    step?: string;
    extra?: Record<string, unknown>;
  }
) {
  return NextResponse.json(
    {
      success: false,
      error,
      ...(opts?.step ? { step: opts.step } : {}),
      ...(opts?.extra ?? {}),
    },
    { status: opts?.status ?? 400 }
  );
}

export function apiSuccess(data: Record<string, unknown>, status = 200) {
  return NextResponse.json({ success: true, ...data }, { status });
}

export function turkishError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  return fallback;
}

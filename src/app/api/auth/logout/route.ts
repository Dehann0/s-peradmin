import { NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth-session";

export const runtime = "nodejs";

export async function POST() {
  try {
    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE, "", {
      ...sessionCookieOptions(0),
      maxAge: 0,
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error ? err.message : "Çıkış yapılamadı.",
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { verifyStaticAdmin } from "@/lib/auth-users";
import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
} from "@/lib/auth-session";

export const runtime = "nodejs";

type LoginBody = {
  email?: string;
  password?: string;
};

export async function POST(request: Request) {
  try {
    let body: LoginBody;
    try {
      body = (await request.json()) as LoginBody;
    } catch {
      return NextResponse.json(
        { success: false, error: "Geçersiz istek gövdesi." },
        { status: 400 }
      );
    }

    const email = String(body.email ?? "").trim();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "E-posta ve şifre zorunludur." },
        { status: 400 }
      );
    }

    const matched = verifyStaticAdmin(email, password);
    if (!matched) {
      return NextResponse.json(
        {
          success: false,
          error: "Hatalı e-posta veya şifre girdiniz!",
        },
        { status: 401 }
      );
    }

    const token = await createSessionToken(matched);
    const response = NextResponse.json({
      success: true,
      email: matched,
    });

    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return response;
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Giriş sırasında beklenmeyen hata.",
      },
      { status: 500 }
    );
  }
}

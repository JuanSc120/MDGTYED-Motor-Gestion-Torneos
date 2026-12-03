export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { validateAndConsumeOtp } from "@/infrastructure/auth/otp";
import { normalizeAppRole } from "@/infrastructure/auth/roles";
import { setSessionCookie, signSessionToken } from "@/infrastructure/auth/session";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: unknown;
      code?: unknown;
      purpose?: unknown;
    };

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const purpose = typeof body.purpose === "string" ? body.purpose.trim() : undefined;

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Debes ingresar un correo válido y un código OTP de 6 dígitos." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado para verificar el código." },
        { status: 404 }
      );
    }

    const outcome = await validateAndConsumeOtp({
      userId: user.id,
      code,
      purpose,
    });

    if (!outcome.ok) {
      const status = outcome.reason === "LOCKED" ? 429 : 401;
      return NextResponse.json(
        {
          error: outcome.message,
          reason: outcome.reason,
          attemptsRemaining: outcome.attemptsRemaining,
        },
        { status }
      );
    }

    const appRole = normalizeAppRole(user.role);
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: appRole,
      twoFactorVerified: true,
    });

    const response = NextResponse.json({
      status: "AUTHENTICATED",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: appRole,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    console.error("[/api/auth/verify-otp]", err);
    return NextResponse.json(
      { error: "No fue posible verificar el código OTP." },
      { status: 500 }
    );
  }
}

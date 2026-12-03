export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import {
  issueOtpForUser,
  OTP_EXPIRATION_MINUTES,
  verifyPassword,
} from "@/infrastructure/auth/otp";
import { maskEmailAddress } from "@/infrastructure/auth/roles";
import { EmailService } from "@/infrastructure/mail/EmailService";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: unknown;
      password?: unknown;
    };

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Debes ingresar correo electrónico y contraseña." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const matches = await verifyPassword(password, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { error: "Correo o contraseña incorrectos." },
        { status: 401 }
      );
    }

    // Siempre exige verificación 2FA OTP real sin emitir cookie JWT aún
    const { code, record } = await issueOtpForUser({
      userId: user.id,
      purpose: "LOGIN",
    });

    const delivery = await EmailService.sendOtpEmail({
      to: user.email,
      recipientName: user.name,
      code,
      purpose: "LOGIN",
      expiresMinutes: OTP_EXPIRATION_MINUTES,
    });

    return NextResponse.json({
      status: "OTP_REQUIRED",
      purpose: "LOGIN",
      email: user.email,
      maskedEmail: maskEmailAddress(user.email),
      userName: user.name,
      role: user.role,
      expiresAt: record.expiresAt.toISOString(),
      delivery,
    });
  } catch (err) {
    console.error("[/api/auth/login]", err);
    return NextResponse.json(
      { error: "Error interno al validar credenciales." },
      { status: 500 }
    );
  }
}

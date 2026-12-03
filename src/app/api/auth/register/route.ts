export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { hashPassword, issueOtpForUser, OTP_EXPIRATION_MINUTES } from "@/infrastructure/auth/otp";
import { maskEmailAddress } from "@/infrastructure/auth/roles";
import { EmailService } from "@/infrastructure/mail/EmailService";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "El nombre debe tener al menos 2 caracteres." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Ingresa un correo electrónico válido." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con ese correo electrónico." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "SPECTATOR",
        twoFactorEnabled: true,
      },
    });

    const { code, record } = await issueOtpForUser({
      userId: user.id,
      purpose: "REGISTER",
    });

    const delivery = await EmailService.sendOtpEmail({
      to: user.email,
      recipientName: user.name,
      code,
      purpose: "REGISTER",
      expiresMinutes: OTP_EXPIRATION_MINUTES,
    });

    return NextResponse.json(
      {
        status: "OTP_REQUIRED",
        purpose: "REGISTER",
        email: user.email,
        maskedEmail: maskEmailAddress(user.email),
        userName: user.name,
        role: user.role,
        expiresAt: record.expiresAt.toISOString(),
        delivery,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[/api/auth/register]", err);
    return NextResponse.json(
      { error: "No fue posible registrar la cuenta." },
      { status: 500 }
    );
  }
}

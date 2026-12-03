export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import {
  checkResendCooldown,
  issueOtpForUser,
  OTP_EXPIRATION_MINUTES,
  OtpPurpose,
} from "@/infrastructure/auth/otp";
import { maskEmailAddress } from "@/infrastructure/auth/roles";
import { EmailService } from "@/infrastructure/mail/EmailService";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: unknown;
      purpose?: unknown;
    };

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const purpose: OtpPurpose =
      body.purpose === "REGISTER" ? "REGISTER" : "LOGIN";

    if (!email) {
      return NextResponse.json(
        { error: "El correo electrónico es obligatorio para reenviar el código." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "No existe ninguna cuenta asociada a ese correo." },
        { status: 404 }
      );
    }

    const cooldown = await checkResendCooldown({ userId: user.id, purpose });
    if (!cooldown.allowed) {
      return NextResponse.json(
        {
          error: `Espera ${cooldown.waitSeconds}s antes de solicitar un nuevo código OTP.`,
          waitSeconds: cooldown.waitSeconds,
        },
        { status: 429 }
      );
    }

    const { code, record } = await issueOtpForUser({
      userId: user.id,
      purpose,
    });

    const delivery = await EmailService.sendOtpEmail({
      to: user.email,
      recipientName: user.name,
      code,
      purpose,
      expiresMinutes: OTP_EXPIRATION_MINUTES,
    });

    return NextResponse.json({
      status: "OTP_SENT",
      email: user.email,
      maskedEmail: maskEmailAddress(user.email),
      purpose,
      expiresAt: record.expiresAt.toISOString(),
      delivery,
    });
  } catch (err) {
    console.error("[/api/auth/resend-otp]", err);
    return NextResponse.json(
      { error: "No fue posible reenviar el código OTP." },
      { status: 500 }
    );
  }
}

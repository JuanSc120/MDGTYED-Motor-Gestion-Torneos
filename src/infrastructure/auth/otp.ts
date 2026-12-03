import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { PrismaClient, VerificationCode } from "@prisma/client";
import { prisma } from "@/infrastructure/database/prisma";

export const OTP_EXPIRATION_MINUTES = 10;
export const MAX_OTP_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 30;

export type OtpPurpose = "REGISTER" | "LOGIN";

export function generateNumericOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function hashOtpCode(code: string): Promise<string> {
  return bcrypt.hash(code, 10);
}

export async function verifyOtpCodeHash(code: string, codeHash: string): Promise<boolean> {
  return bcrypt.compare(code, codeHash);
}

export async function issueOtpForUser(params: {
  userId: string;
  purpose: OtpPurpose;
  expiresInMs?: number;
  db?: PrismaClient;
}): Promise<{ code: string; record: VerificationCode }> {
  const db = params.db ?? prisma;
  const code = generateNumericOtp();
  const codeHash = await hashOtpCode(code);
  const ttlMs = params.expiresInMs ?? OTP_EXPIRATION_MINUTES * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);

  const record = await db.$transaction(async (tx) => {
    await tx.verificationCode.updateMany({
      where: {
        userId: params.userId,
        used: false,
      },
      data: { used: true },
    });

    return tx.verificationCode.create({
      data: {
        userId: params.userId,
        codeHash,
        purpose: params.purpose,
        expiresAt,
        used: false,
        attempts: 0,
      },
    });
  });

  return { code, record };
}

export async function checkResendCooldown(params: {
  userId: string;
  purpose?: string;
  cooldownSeconds?: number;
  db?: PrismaClient;
}): Promise<{ allowed: boolean; waitSeconds: number }> {
  const db = params.db ?? prisma;
  const cooldownSec = params.cooldownSeconds ?? RESEND_COOLDOWN_SECONDS;

  const latest = await db.verificationCode.findFirst({
    where: {
      userId: params.userId,
      ...(params.purpose ? { purpose: params.purpose } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latest) {
    return { allowed: true, waitSeconds: 0 };
  }

  const elapsedMs = Date.now() - latest.createdAt.getTime();
  const remainingMs = cooldownSec * 1000 - elapsedMs;
  if (remainingMs > 0) {
    return {
      allowed: false,
      waitSeconds: Math.ceil(remainingMs / 1000),
    };
  }

  return { allowed: true, waitSeconds: 0 };
}

export type VerifyOtpOutcome =
  | { ok: true; record: VerificationCode }
  | {
      ok: false;
      reason: "NO_CODE" | "EXPIRED" | "LOCKED" | "INVALID_CODE";
      message: string;
      attemptsRemaining: number;
    };

export async function validateAndConsumeOtp(params: {
  userId: string;
  code: string;
  purpose?: string;
  db?: PrismaClient;
}): Promise<VerifyOtpOutcome> {
  const db = params.db ?? prisma;
  const cleanCode = params.code.trim();

  const latest = await db.verificationCode.findFirst({
    where: {
      userId: params.userId,
      used: false,
      ...(params.purpose ? { purpose: params.purpose } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latest) {
    return {
      ok: false,
      reason: "NO_CODE",
      message: "No hay un código activo pendiente. Solicita uno nuevo.",
      attemptsRemaining: 0,
    };
  }

  if (latest.attempts >= MAX_OTP_ATTEMPTS) {
    await db.verificationCode.update({
      where: { id: latest.id },
      data: { used: true },
    });
    return {
      ok: false,
      reason: "LOCKED",
      message: `Código bloqueado tras ${MAX_OTP_ATTEMPTS} intentos fallidos. Solicita un reenvío.`,
      attemptsRemaining: 0,
    };
  }

  if (latest.expiresAt.getTime() <= Date.now()) {
    await db.verificationCode.update({
      where: { id: latest.id },
      data: { used: true },
    });
    return {
      ok: false,
      reason: "EXPIRED",
      message: "El código de verificación ha expirado (10 min). Solicita un nuevo código.",
      attemptsRemaining: 0,
    };
  }

  const matches = await verifyOtpCodeHash(cleanCode, latest.codeHash);
  if (!matches) {
    const updated = await db.verificationCode.update({
      where: { id: latest.id },
      data: { attempts: { increment: 1 } },
    });
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - updated.attempts);
    if (remaining === 0) {
      await db.verificationCode.update({
        where: { id: latest.id },
        data: { used: true },
      });
      return {
        ok: false,
        reason: "LOCKED",
        message: `Has alcanzado el máximo de ${MAX_OTP_ATTEMPTS} intentos fallidos. Solicita un nuevo código.`,
        attemptsRemaining: 0,
      };
    }
    return {
      ok: false,
      reason: "INVALID_CODE",
      message: `Código OTP incorrecto. Te quedan ${remaining} intento(s).`,
      attemptsRemaining: remaining,
    };
  }

  const consumed = await db.verificationCode.update({
    where: { id: latest.id },
    data: { used: true },
  });

  return { ok: true, record: consumed };
}

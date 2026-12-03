export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/infrastructure/auth/otp";
import { normalizeAppRole } from "@/infrastructure/auth/roles";
import { getSessionFromRequest } from "@/infrastructure/auth/session";
import { prisma } from "@/infrastructure/database/prisma";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  if (session.role !== "ORGANIZER") {
    return NextResponse.json({ error: "Requiere rol ORGANIZER." }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const logs = await prisma.auditLogRecord.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: normalizeAppRole(u.role),
      twoFactorEnabled: u.twoFactorEnabled,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    })),
    auditLogs: logs.map((l) => ({
      id: l.id,
      tournamentId: l.tournamentId,
      action: l.action,
      actor: l.actorName,
      role: l.actorRole,
      reason: l.reason ?? "",
      timestamp: l.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  if (session.role !== "ORGANIZER") {
    return NextResponse.json({ error: "Requiere rol ORGANIZER." }, { status: 403 });
  }

  const body = (await req.json()) as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
    twoFactorEnabled?: boolean;
  };
  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const role = normalizeAppRole(body.role);

  if (name.length < 2 || !email.includes("@") || password.length < 6) {
    return NextResponse.json(
      { error: "Nombre, correo válido y contraseña (mín. 6) son obligatorios." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "El correo ya existe." }, { status: 409 });
  }

  const created = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      role,
      twoFactorEnabled: body.twoFactorEnabled ?? true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  if (session.role !== "ORGANIZER") {
    return NextResponse.json({ error: "Requiere rol ORGANIZER." }, { status: 403 });
  }

  const body = (await req.json()) as {
    userId?: string;
    role?: string;
    twoFactorEnabled?: boolean;
  };
  const userId = (body.userId ?? "").trim();
  if (!userId) {
    return NextResponse.json({ error: "userId obligatorio." }, { status: 400 });
  }

  if (userId === session.userId && body.role && normalizeAppRole(body.role) !== "ORGANIZER") {
    return NextResponse.json(
      { error: "No puedes degradar tu propio rol de Organizador." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(body.role ? { role: normalizeAppRole(body.role) } : {}),
      ...(body.twoFactorEnabled !== undefined
        ? { twoFactorEnabled: Boolean(body.twoFactorEnabled) }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
    },
  });

  return NextResponse.json({ user: updated });
}

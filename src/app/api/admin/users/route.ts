export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/infrastructure/auth/otp";
import { normalizeAppRole } from "@/infrastructure/auth/roles";
import { getSessionFromRequest, SessionPayload } from "@/infrastructure/auth/session";
import { prisma } from "@/infrastructure/database/prisma";

async function requireGlobalAdmin(
  req: NextRequest
): Promise<{ session: SessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return { error: NextResponse.json({ error: "No autenticado." }, { status: 401 }) };
  }
  if (session.role !== "ADMIN") {
    return {
      error: NextResponse.json(
        { error: "Acceso denegado (403): exclusivo para el Administrador global." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function GET(req: NextRequest) {
  const guard = await requireGlobalAdmin(req);
  if (guard.error) return guard.error;

  const [users, logs, tournaments] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        twoFactorEnabled: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            tournaments: true,
            staffAssignments: true,
          },
        },
      },
    }),
    prisma.auditLogRecord.findMany({
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
    prisma.tournamentRecord.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        disciplineId: true,
        format: true,
        state: true,
        isPublished: true,
        updatedAt: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: { staff: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: normalizeAppRole(u.role),
      twoFactorEnabled: u.twoFactorEnabled,
      ownedTournamentsCount: u._count.tournaments,
      staffAssignmentsCount: u._count.staffAssignments,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    })),
    tournaments: tournaments.map((t) => ({
      id: t.id,
      name: t.name,
      disciplineId: t.disciplineId,
      format: t.format,
      state: t.state,
      isPublished: t.isPublished,
      ownerName: t.owner.name,
      ownerEmail: t.owner.email,
      staffCount: t._count.staff,
      updatedAt: t.updatedAt.toISOString(),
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
  const guard = await requireGlobalAdmin(req);
  if (guard.error) return guard.error;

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
  const guard = await requireGlobalAdmin(req);
  if (guard.error) return guard.error;

  const body = (await req.json()) as {
    userId?: string;
    role?: string;
    twoFactorEnabled?: boolean;
  };
  const userId = (body.userId ?? "").trim();
  if (!userId) {
    return NextResponse.json({ error: "userId obligatorio." }, { status: 400 });
  }

  if (
    userId === guard.session.userId &&
    body.role &&
    normalizeAppRole(body.role) !== "ADMIN"
  ) {
    return NextResponse.json(
      { error: "No puedes degradar tu propia cuenta de Administrador global." },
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

export async function DELETE(req: NextRequest) {
  const guard = await requireGlobalAdmin(req);
  if (guard.error) return guard.error;

  let userId = new URL(req.url).searchParams.get("userId")?.trim() ?? "";
  if (!userId) {
    try {
      const body = (await req.json()) as { userId?: string };
      userId = (body.userId ?? "").trim();
    } catch {
      // Sin cuerpo JSON
    }
  }

  if (!userId) {
    return NextResponse.json({ error: "userId obligatorio para eliminar." }, { status: 400 });
  }

  if (userId === guard.session.userId) {
    return NextResponse.json(
      { error: "No puedes eliminar tu propia cuenta de Administrador global." },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    return NextResponse.json({ error: "El usuario no existe." }, { status: 404 });
  }

  await prisma.user.delete({ where: { id: userId } });
  return NextResponse.json({ ok: true, id: userId });
}

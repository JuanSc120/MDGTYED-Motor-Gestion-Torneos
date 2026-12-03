export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getEffectiveTournamentRole } from "@/infrastructure/auth/permissions";
import { getSessionFromRequest } from "@/infrastructure/auth/session";
import { prisma } from "@/infrastructure/database/prisma";
import { PrismaTournamentRepository } from "@/infrastructure/repositories/PrismaTournamentRepository";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const repo = new PrismaTournamentRepository();
  const found = await repo.findById(id);
  if (!found) {
    return NextResponse.json({ error: `No existe el torneo ${id}.` }, { status: 404 });
  }

  const effectiveRole = getEffectiveTournamentRole(
    session,
    { ownerId: found.record.ownerId },
    found.staff
  );

  if (effectiveRole !== "ADMIN" && effectiveRole !== "OWNER") {
    return NextResponse.json(
      { error: "Solo el creador del torneo o el administrador pueden ver el staff." },
      { status: 403 }
    );
  }

  return NextResponse.json({ staff: found.staff });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await req.json()) as { email?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Ingresa un correo electrónico válido para asignar al planillero." },
        { status: 400 }
      );
    }

    const repo = new PrismaTournamentRepository();
    const found = await repo.findById(id);
    if (!found) {
      return NextResponse.json({ error: `No existe el torneo ${id}.` }, { status: 404 });
    }

    const effectiveRole = getEffectiveTournamentRole(
      session,
      { ownerId: found.record.ownerId },
      found.staff
    );

    if (effectiveRole !== "ADMIN" && effectiveRole !== "OWNER") {
      return NextResponse.json(
        {
          error:
            "Acceso denegado (403): solo el creador del torneo o el administrador pueden asignar planilleros.",
        },
        { status: 403 }
      );
    }

    const targetUser = await prisma.user.findUnique({ where: { email } });
    if (!targetUser) {
      return NextResponse.json(
        { error: "Ese usuario debe registrarse primero en MDGTYED." },
        { status: 404 }
      );
    }

    if (targetUser.id === found.record.ownerId) {
      return NextResponse.json(
        {
          error:
            "El propietario del torneo ya tiene control total y no necesita invitación como planillero.",
        },
        { status: 400 }
      );
    }

    const alreadyAssigned = found.staff.some((s) => s.userId === targetUser.id);
    if (alreadyAssigned) {
      return NextResponse.json(
        { error: "Ese usuario ya es planillero autorizado en este torneo." },
        { status: 409 }
      );
    }

    const staffMember = await repo.addStaffMember({
      tournamentId: id,
      targetUserId: targetUser.id,
      role: "SCOREKEEPER",
      actorUserId: session.userId,
      actorName: session.name,
      actorRole: effectiveRole,
    });

    const refreshed = await repo.findById(id);
    return NextResponse.json(
      {
        staffMember,
        staff: refreshed?.staff ?? [staffMember],
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/tournaments/[id]/staff]", err);
    return NextResponse.json(
      { error: "No fue posible asignar el planillero al torneo." },
      { status: 500 }
    );
  }
}

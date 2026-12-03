export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getEffectiveTournamentRole } from "@/infrastructure/auth/permissions";
import { getSessionFromRequest } from "@/infrastructure/auth/session";
import { ValidationError } from "@/domain/errors/DomainError";
import { PrismaTournamentRepository } from "@/infrastructure/repositories/PrismaTournamentRepository";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const { id, userId } = await context.params;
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
            "Acceso denegado (403): solo el creador del torneo o el administrador pueden revocar planilleros.",
        },
        { status: 403 }
      );
    }

    await repo.removeStaffMember({
      tournamentId: id,
      targetUserId: userId,
      actorUserId: session.userId,
      actorName: session.name,
      actorRole: effectiveRole,
    });

    const refreshed = await repo.findById(id);
    return NextResponse.json({ ok: true, staff: refreshed?.staff ?? [] });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error("[DELETE /api/tournaments/[id]/staff/[userId]]", err);
    return NextResponse.json(
      { error: "No fue posible remover al planillero del torneo." },
      { status: 500 }
    );
  }
}

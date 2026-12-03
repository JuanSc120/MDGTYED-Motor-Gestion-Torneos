export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { RulesService } from "@/application/services/RulesService";
import { ScoreService } from "@/application/services/ScoreService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { CrestIcon, CrestStyle, Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  MatchEventType,
  MatchScore,
  ScoringStrategyKey,
  TieBreakStrategyKey,
} from "@/domain/entities/types";
import { DomainError } from "@/domain/errors/DomainError";
import {
  EffectiveTournamentRole,
  getEffectiveTournamentRole,
  getTournamentPermissions,
} from "@/infrastructure/auth/permissions";
import { toDomainRole } from "@/infrastructure/auth/roles";
import { getSessionFromRequest, SessionPayload } from "@/infrastructure/auth/session";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import {
  PrismaTournamentRepository,
  PrismaTournamentWithMeta,
} from "@/infrastructure/repositories/PrismaTournamentRepository";

const SCOREKEEPER_ALLOWED_ACTIONS = new Set([
  "MATCH_TRANSITION",
  "ADD_EVENT",
  "START_MATCH",
  "HALFTIME_MATCH",
  "RESUME_MATCH",
  "SUSPEND_MATCH",
  "RECOVER_MATCH",
  "UPDATE_SCORE",
  "FINISH_MATCH",
  "REGISTER_EVENT",
]);

function formatDetailPayload(
  data: PrismaTournamentWithMeta,
  effectiveRole: EffectiveTournamentRole,
  session: SessionPayload | null,
  groupName?: string
) {
  const engine = new StandingsEngine();
  const domainRole = toDomainRole(effectiveRole);
  const standings = engine.calculateStandings(data.tournament, {
    viewerRole: domainRole,
    groupName: groupName && groupName !== "ALL" ? groupName : undefined,
  });
  const teamStats = engine.getTeamStatistics(data.tournament, domainRole);
  const playerStats = engine.getPlayerStatistics(data.tournament, domainRole);
  const permissions = getTournamentPermissions(effectiveRole, session);
  const canViewAudit = effectiveRole !== "SPECTATOR";

  return {
    tournament: data.serialized,
    standings,
    teamStats,
    playerStats,
    ownerId: data.record.ownerId,
    isOwner: Boolean(session && data.record.ownerId === session.userId),
    effectiveRole,
    permissions,
    staff: permissions.canManageTournament ? data.staff : [],
    auditLog: canViewAudit
      ? data.auditLogs.map((a) => ({
          id: a.id,
          tournamentId: a.tournamentId,
          entityType: "TOURNAMENT" as const,
          entityId: a.tournamentId,
          action: a.action,
          actor: a.actorName,
          role: toDomainRole(a.actorRole),
          reason: a.reason ?? "",
          previousValue: a.previousValueJson ? JSON.parse(a.previousValueJson) : undefined,
          newValue: a.newValueJson ? JSON.parse(a.newValueJson) : undefined,
          timestamp: a.createdAt.toISOString(),
        }))
      : [],
  };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionFromRequest(req);
    const groupName = new URL(req.url).searchParams.get("groupName") ?? undefined;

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

    if (!found.record.isPublished && effectiveRole === "SPECTATOR") {
      return NextResponse.json(
        { error: "Torneo privado: acceso restringido.", accessRestricted: true },
        { status: 403 }
      );
    }

    return NextResponse.json(formatDetailPayload(found, effectiveRole, session, groupName));
  } catch (err) {
    if (err instanceof DomainError) {
      const status = err.code === "AUTHORIZATION_ERROR" ? 403 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    console.error("[GET /api/tournaments/[id]]", err);
    return NextResponse.json(
      { error: "No fue posible obtener el detalle del torneo." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Debes iniciar sesión para operar sobre un torneo." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;
    const rawAction = String(body.action ?? "").trim();

    if (!rawAction) {
      return NextResponse.json(
        { error: "Debes especificar la acción a ejecutar." },
        { status: 400 }
      );
    }

    const prismaRepo = new PrismaTournamentRepository();
    const found = await prismaRepo.findById(id);
    if (!found) {
      return NextResponse.json({ error: `No existe el torneo ${id}.` }, { status: 404 });
    }

    const effectiveRole = getEffectiveTournamentRole(
      session,
      { ownerId: found.record.ownerId },
      found.staff
    );

    if (effectiveRole === "SPECTATOR") {
      return NextResponse.json(
        {
          error:
            "Acceso denegado (403): solo el creador del torneo, planilleros asignados o el administrador pueden modificarlo.",
        },
        { status: 403 }
      );
    }

    let action = rawAction;
    if (rawAction === "MATCH_TRANSITION") {
      const candidate = String(body.transition ?? body.matchAction ?? "").trim();
      if (
        !candidate ||
        !SCOREKEEPER_ALLOWED_ACTIONS.has(candidate) ||
        candidate === "MATCH_TRANSITION"
      ) {
        return NextResponse.json(
          { error: `Transición de partido no válida: ${candidate || "vacía"}.` },
          { status: 400 }
        );
      }
      action = candidate;
    } else if (rawAction === "ADD_EVENT") {
      action = "REGISTER_EVENT";
    }

    if (
      effectiveRole === "SCOREKEEPER" &&
      !SCOREKEEPER_ALLOWED_ACTIONS.has(rawAction)
    ) {
      return NextResponse.json(
        {
          error: `Acceso denegado (403): como Planillero asignado solo puedes operar partidos y eventos, no "${rawAction}".`,
        },
        { status: 403 }
      );
    }

    const expectedVersion =
      typeof body.expectedVersion === "number"
        ? body.expectedVersion
        : found.record.version;

    if (expectedVersion !== found.record.version) {
      return NextResponse.json(
        {
          error: `Conflicto de concurrencia (409): versión esperada ${expectedVersion}, actual ${found.record.version}. Recarga el torneo antes de continuar.`,
          code: "CONCURRENCY_CONFLICT",
        },
        { status: 409 }
      );
    }

    const memRepo = new InMemoryTournamentRepository();
    const memAuditRepo = new InMemoryAuditRepository();
    const memAudit = new AuditLogService(memAuditRepo);
    const participantService = new ParticipantService(memRepo, memAudit);
    const scoreService = new ScoreService(memRepo, memAudit);
    const eventService = new EventService(memRepo, memAudit);
    const standingsEngine = new StandingsEngine();
    const rulesService = new RulesService(memRepo, standingsEngine, memAudit);

    memRepo.save(found.tournament);
    const domainRole = toDomainRole(effectiveRole);
    const actor = session.name;

    // Acción de solo lectura (vista previa de reglas)
    if (action === "PREVIEW_RULES") {
      const preview = rulesService.previewRuleChange(id, {
        scoringStrategyKey: body.scoringStrategyKey as ScoringStrategyKey | undefined,
        tieBreakOrder: body.tieBreakOrder as TieBreakStrategyKey[] | undefined,
      });
      return NextResponse.json({ preview });
    }

    switch (action) {
      case "OPEN_REGISTRATION":
        participantService.openRegistration(id, actor, domainRole);
        break;
      case "CLOSE_REGISTRATION":
        participantService.closeRegistration(id, actor, domainRole);
        break;
      case "REOPEN_REGISTRATION":
        participantService.reopenRegistration(id, actor, domainRole);
        break;
      case "CLOSE_AND_GENERATE_FIXTURE":
        if (!found.tournament.isRegistrationClosed()) {
          participantService.closeRegistration(id, actor, domainRole);
        }
        participantService.generateFixture(id, actor, domainRole);
        break;
      case "SEED_DEMO_PARTICIPANTS":
        participantService.seedDemoParticipants(id, actor, domainRole);
        break;
      case "REGISTER_PARTICIPANT": {
        const pId = String(
          body.participantId ||
            `prt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
        );
        const pName = String(body.participantName ?? "");
        const playerNames = Array.isArray(body.players)
          ? body.players.map((x) => String(x)).filter((x) => x.trim().length > 0)
          : [];
        const players = playerNames.map(
          (plName, idx) =>
            new Player({
              id: `${pId}_p${idx + 1}`,
              name: plName,
              participantId: pId,
              number: idx + 1,
              ign: found.tournament.category === "ESPORTS" ? plName : undefined,
            })
        );
        const participant = new Participant({
          id: pId,
          name: pName,
          shortName: body.shortName ? String(body.shortName) : undefined,
          tag: body.tag ? String(body.tag) : undefined,
          primaryColor: body.primaryColor ? String(body.primaryColor) : undefined,
          secondaryColor: body.secondaryColor ? String(body.secondaryColor) : undefined,
          crestStyle: body.crestStyle as CrestStyle | undefined,
          crestIcon: body.crestIcon as CrestIcon | undefined,
          customLogoUrl: body.customLogoUrl ? String(body.customLogoUrl) : undefined,
          players,
        });
        participantService.registerParticipant(id, participant, actor, domainRole);
        break;
      }
      case "REMOVE_PARTICIPANT":
        participantService.removeParticipant(
          id,
          String(body.participantId ?? ""),
          actor,
          domainRole
        );
        break;
      case "ADD_OR_UPDATE_PLAYER": {
        const playerObj = (body.player ?? {}) as {
          id?: string;
          name?: string;
          ign?: string;
          number?: number;
          position?: string;
        };
        participantService.addOrUpdateRosterPlayer(
          id,
          String(body.participantId ?? ""),
          {
            id: playerObj.id,
            name: String(playerObj.name ?? ""),
            ign: playerObj.ign,
            number: playerObj.number,
            position: playerObj.position,
          },
          actor,
          domainRole
        );
        break;
      }
      case "GENERATE_FIXTURE":
        participantService.generateFixture(id, actor, domainRole);
        break;
      case "GENERATE_SWISS_ROUND":
        participantService.generateSwissNextRound(id, actor, domainRole);
        break;
      case "START_TOURNAMENT":
        participantService.startTournament(id, actor, domainRole);
        break;
      case "PAUSE_TOURNAMENT":
        participantService.pauseTournament(
          id,
          actor,
          domainRole,
          String(body.reason ?? "Pausa administrativa")
        );
        break;
      case "RESUME_TOURNAMENT":
        participantService.resumeTournament(id, actor, domainRole);
        break;
      case "FINALIZE_TOURNAMENT":
        participantService.finalizeTournament(id, actor, domainRole);
        break;
      case "TOGGLE_PUBLISH":
        participantService.setPublished(id, Boolean(body.isPublished), actor, domainRole);
        break;
      case "START_MATCH":
        scoreService.startMatch(id, String(body.matchId ?? ""), actor, domainRole);
        break;
      case "HALFTIME_MATCH":
        scoreService.setHalftime(id, String(body.matchId ?? ""), actor, domainRole);
        break;
      case "RESUME_MATCH":
        scoreService.resumeMatch(id, String(body.matchId ?? ""), actor, domainRole);
        break;
      case "SUSPEND_MATCH":
        scoreService.suspendMatch(
          id,
          String(body.matchId ?? ""),
          String(body.reason ?? "Suspensión operativa"),
          actor,
          domainRole
        );
        break;
      case "RECOVER_MATCH":
        scoreService.recoverMatch(id, String(body.matchId ?? ""), actor, domainRole);
        break;
      case "UPDATE_SCORE":
        scoreService.updateProvisionalScore(
          id,
          String(body.matchId ?? ""),
          body.score as Omit<MatchScore, "isOfficial">,
          actor,
          domainRole
        );
        break;
      case "FINISH_MATCH":
        scoreService.finishMatch(
          id,
          String(body.matchId ?? ""),
          actor,
          domainRole,
          body.score as Omit<MatchScore, "isOfficial"> | undefined
        );
        break;
      case "CORRECT_SCORE":
        scoreService.correctOfficialScore(
          id,
          String(body.matchId ?? ""),
          body.score as Omit<MatchScore, "isOfficial">,
          String(body.reason ?? ""),
          actor,
          domainRole
        );
        break;
      case "REGISTER_EVENT":
        eventService.registerEvent(
          {
            tournamentId: id,
            matchId: String(body.matchId ?? ""),
            participantId: String(body.participantId ?? ""),
            playerId: body.playerId ? String(body.playerId) : undefined,
            type: body.eventType as MatchEventType,
            minuteOrPeriod: Number(body.minuteOrPeriod ?? 1),
            value: body.value ? Number(body.value) : 1,
          },
          actor,
          domainRole
        );
        break;
      case "APPLY_RULES":
        rulesService.applyRuleChange(
          id,
          {
            scoringStrategyKey: body.scoringStrategyKey as ScoringStrategyKey | undefined,
            tieBreakOrder: body.tieBreakOrder as TieBreakStrategyKey[] | undefined,
          },
          actor,
          domainRole,
          String(body.reason ?? "Actualización de reglas")
        );
        break;
      default:
        return NextResponse.json(
          { error: `Acción no soportada: ${action}` },
          { status: 400 }
        );
    }

    const updatedDomain = memRepo.findById(id)!;
    const latestMemAudit = memAuditRepo.findByTournament(id).slice(-1)[0];

    const saved = await prismaRepo.saveMutationWithAudit({
      tournament: updatedDomain,
      expectedVersion,
      actorUserId: session.userId,
      actorName: session.name,
      actorRole: effectiveRole,
      action,
      reason: latestMemAudit?.reason ?? (typeof body.reason === "string" ? body.reason : action),
      previousValue: latestMemAudit?.previousValue,
      newValue: latestMemAudit?.newValue,
    });

    const groupName = typeof body.groupName === "string" ? body.groupName : undefined;
    return NextResponse.json(formatDetailPayload(saved, effectiveRole, session, groupName));
  } catch (err) {
    if (err instanceof DomainError) {
      const status =
        err.code === "CONCURRENCY_CONFLICT"
          ? 409
          : err.code === "AUTHORIZATION_ERROR"
            ? 403
            : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    console.error("[PATCH /api/tournaments/[id]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al actualizar torneo." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Autenticación requerida para eliminar torneos." },
      { status: 401 }
    );
  }

  try {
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
        {
          error:
            "Acceso denegado (403): solo el propietario del torneo o el Administrador global pueden eliminarlo.",
        },
        { status: 403 }
      );
    }

    await repo.deleteById(id);
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("[DELETE /api/tournaments/[id]]", err);
    return NextResponse.json(
      { error: "No fue posible eliminar el torneo." },
      { status: 500 }
    );
  }
}

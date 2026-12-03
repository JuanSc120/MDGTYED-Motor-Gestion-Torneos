export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { AuditLogService } from "@/application/services/AuditLogService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { ScoreService } from "@/application/services/ScoreService";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { CrestIcon, CrestStyle, Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  DisciplineId,
  DisciplineRuntimeConfig,
  ScoringStrategyKey,
  SeriesFormat,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
  getBestOfCount,
} from "@/domain/entities/types";
import { DomainError } from "@/domain/errors/DomainError";
import { getTournamentPermissions } from "@/infrastructure/auth/permissions";
import { getSessionFromRequest } from "@/infrastructure/auth/session";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { PrismaTournamentRepository } from "@/infrastructure/repositories/PrismaTournamentRepository";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    const repo = new PrismaTournamentRepository();
    const list = await repo.listSerialized(session);

    return NextResponse.json({
      role: session?.role ?? "SPECTATOR",
      isAuthenticated: Boolean(session),
      tournaments: list,
    });
  } catch (err) {
    console.error("[GET /api/tournaments]", err);
    return NextResponse.json(
      { error: "No fue posible consultar los torneos." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Debes iniciar sesión para crear y gestionar tus propios torneos." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const disciplineId = (body.disciplineId as DisciplineId | undefined) ?? "FOOTBALL";
    const meta = DISCIPLINE_CATALOG[disciplineId];
    if (!meta) {
      return NextResponse.json(
        { error: `Disciplina desconocida: ${String(body.disciplineId)}` },
        { status: 400 }
      );
    }

    const category =
      (body.category as DisciplineCategory | undefined) ?? meta.category;
    const seriesFormat =
      (body.seriesFormat as SeriesFormat | undefined) ?? meta.defaultSeriesFormat;
    const format = body.format as TournamentFormat;
    const maxParticipants = Number(body.maxParticipants ?? 8);
    const minParticipants =
      body.minParticipants !== undefined ? Number(body.minParticipants) : undefined;
    const groupsCount =
      body.groupsCount !== undefined ? Number(body.groupsCount) : undefined;
    const openRegistrationImmediately = Boolean(body.openRegistrationImmediately);
    const autoSeedMatches = Boolean(body.autoSeedMatches);

    const rawParticipants = Array.isArray(body.initialParticipants)
      ? (body.initialParticipants as Array<{
          id?: string;
          name: string;
          shortName?: string;
          tag?: string;
          primaryColor?: string;
          secondaryColor?: string;
          crestStyle?: CrestStyle;
          crestIcon?: CrestIcon;
          customLogoUrl?: string;
          seed?: number;
          players?: Array<string | { id?: string; name: string; ign?: string; number?: number; position?: string }>;
        }>)
      : [];

    const initialParticipants = rawParticipants.map((item, idx) => {
      const pId =
        item.id?.trim() ||
        `prt_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
      const players = (item.players ?? []).map((pl, pIdx) => {
        if (typeof pl === "string") {
          return new Player({
            id: `${pId}_p${pIdx + 1}`,
            name: pl,
            participantId: pId,
            number: pIdx + 1,
            ign: category === "ESPORTS" ? pl : undefined,
          });
        }
        return new Player({
          id: pl.id || `${pId}_p${pIdx + 1}`,
          name: pl.name,
          participantId: pId,
          number: pl.number ?? pIdx + 1,
          position: pl.position,
          ign: pl.ign ?? (category === "ESPORTS" ? pl.name : undefined),
        });
      });

      return new Participant({
        id: pId,
        name: item.name,
        shortName: item.shortName ?? item.tag,
        tag: item.tag ?? item.shortName,
        primaryColor: item.primaryColor,
        secondaryColor: item.secondaryColor,
        crestStyle: item.crestStyle,
        crestIcon: item.crestIcon,
        customLogoUrl: item.customLogoUrl,
        seed: item.seed ?? idx + 1,
        players,
      });
    });

    const builder = new TournamentBuilder();
    if (typeof body.id === "string" && body.id.trim()) {
      builder.setId(body.id.trim());
    }

    builder
      .setBasicInfo(
        String(body.name ?? ""),
        String(body.organizer ?? session.name),
        Boolean(body.isPublished)
      )
      .setDiscipline(category, disciplineId)
      .setFormat(format, seriesFormat, maxParticipants, groupsCount)
      .setScoringStrategy(
        (body.scoringStrategyKey as ScoringStrategyKey | undefined) ?? meta.defaultScoringKey
      )
      .setTieBreakStrategies(
        (body.tieBreakOrder as TieBreakStrategyKey[] | undefined) ?? [...meta.defaultTieBreakOrder]
      );

    if (minParticipants !== undefined) {
      builder.setCapacity(minParticipants, maxParticipants);
    }
    if (Array.isArray(body.phases) && body.phases.length > 0) {
      builder.setPhases(body.phases as TournamentPhaseConfig[]);
    }
    if (typeof body.statisticsStrategyKey === "string") {
      builder.setStatisticsStrategy(body.statisticsStrategyKey as StatisticsStrategyKey);
    }
    if (body.disciplineConfig && typeof body.disciplineConfig === "object") {
      builder.setDisciplineConfig(body.disciplineConfig as DisciplineRuntimeConfig);
    }
    if (initialParticipants.length > 0) {
      builder.addInitialParticipants(initialParticipants);
    }

    const tournament = builder.build();

    // Ejecutar transiciones iniciales opcionales en memoria antes de persistir en SQLite
    const memRepo = new InMemoryTournamentRepository();
    const memAudit = new AuditLogService(new InMemoryAuditRepository());
    const participantService = new ParticipantService(memRepo, memAudit);
    const scoreService = new ScoreService(memRepo, memAudit);
    memRepo.save(tournament);

    if (openRegistrationImmediately || autoSeedMatches) {
      participantService.openRegistration(tournament.id, session.name, "ORGANIZER");
    }

    const minCap = tournament.capacity.min;
    if (autoSeedMatches && tournament.getParticipants().length >= minCap) {
      participantService.closeRegistration(tournament.id, session.name, "ORGANIZER");
      participantService.generateFixture(tournament.id, session.name, "ORGANIZER");
      participantService.startTournament(tournament.id, session.name, "ORGANIZER");

      const loaded = memRepo.findById(tournament.id)!;
      const playable = loaded
        .getMatches()
        .filter((m) => !m.isBye && m.homeParticipantId && m.awayParticipantId);
      const toSimulate = playable.slice(0, Math.min(2, playable.length));
      toSimulate.forEach((m, idx) => {
        scoreService.startMatch(tournament.id, m.id, session.name, "REFEREE");
        const winHome = idx % 2 === 0;
        const bo = getBestOfCount(seriesFormat);
        const homeFinal = bo >= 3 ? (winHome ? 2 : 1) : winHome ? 3 : 1;
        const awayFinal = bo >= 3 ? (winHome ? 1 : 2) : winHome ? 1 : 2;
        scoreService.finishMatch(tournament.id, m.id, session.name, "REFEREE", {
          home: homeFinal,
          away: awayFinal,
        });
      });
    }

    const finalDomain = memRepo.findById(tournament.id)!;
    const prismaRepo = new PrismaTournamentRepository();
    const effectiveRole = session.role === "ADMIN" ? "ADMIN" : "OWNER";
    const saved = await prismaRepo.createWithAudit({
      tournament: finalDomain,
      ownerId: session.userId,
      actorName: session.name,
      actorRole: effectiveRole,
      reason: `Creación de torneo "${finalDomain.name}" (${finalDomain.disciplineId} · ${finalDomain.format})`,
    });

    return NextResponse.json(
      {
        tournament: {
          ...saved.serialized,
          ownerId: session.userId,
          isOwner: true,
          effectiveRole,
          permissions: getTournamentPermissions(effectiveRole, session),
        },
        auditLogs: saved.auditLogs.map((a) => ({
          id: a.id,
          tournamentId: a.tournamentId,
          actor: a.actorName,
          role: a.actorRole,
          action: a.action,
          reason: a.reason ?? "",
          timestamp: a.createdAt.toISOString(),
        })),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DomainError) {
      const status =
        err.code === "AUTHORIZATION_ERROR"
          ? 403
          : err.code === "CONCURRENCY_CONFLICT"
            ? 409
            : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    console.error("[POST /api/tournaments]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al crear torneo." },
      { status: 500 }
    );
  }
}

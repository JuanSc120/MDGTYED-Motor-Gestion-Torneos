import { NextRequest, NextResponse } from "next/server";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  DisciplineId,
  MatchEventType,
  MatchScore,
  ScoringStrategyKey,
  SeriesFormat,
  SportModality,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
  UserRole,
  modalityToDisciplineId,
} from "@/domain/entities/types";
import { DomainError } from "@/domain/errors/DomainError";
import { getMdgtyedContainer } from "@/infrastructure/MdgtyedContainer";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";

function serializeView(tournamentId?: string, viewerRole: UserRole = "ORGANIZER") {
  const container = getMdgtyedContainer();
  const allTournaments = container.tournamentRepo.findAll();
  const visibleTournaments =
    viewerRole === "SPECTATOR"
      ? allTournaments.filter((t) => t.getIsPublished())
      : allTournaments;

  const selected =
    (tournamentId
      ? container.tournamentRepo.findById(tournamentId)
      : visibleTournaments[0] ?? allTournaments[0]) ?? null;

  if (!selected) {
    return {
      tournaments: [],
      selected: null,
      standings: [],
      teamStats: [],
      playerStats: [],
      auditLog: [],
    };
  }

  let standings: ReturnType<typeof container.standingsEngine.calculateStandings> = [];
  let teamStats: ReturnType<typeof container.standingsEngine.getTeamStatistics> = [];
  let playerStats: ReturnType<typeof container.standingsEngine.getPlayerStatistics> = [];
  let accessRestricted = false;

  try {
    standings = container.standingsEngine.calculateStandings(selected, { viewerRole });
    teamStats = container.standingsEngine.getTeamStatistics(selected, viewerRole);
    playerStats = container.standingsEngine.getPlayerStatistics(selected, viewerRole);
  } catch (err) {
    if (err instanceof DomainError && err.code === "AUTHORIZATION_ERROR") {
      accessRestricted = true;
    } else {
      throw err;
    }
  }

  return {
    tournaments: visibleTournaments.map((t) => ({
      id: t.id,
      name: t.name,
      organizer: t.organizer,
      category: t.category,
      disciplineId: t.disciplineId,
      modality: t.modality,
      format: t.format,
      seriesFormat: t.seriesFormat,
      status: t.getStatus(),
      isPublished: t.getIsPublished(),
      participantCount: t.getParticipants().length,
      maxParticipants: t.capacity.max,
    })),
    selected: accessRestricted ? null : InMemoryTournamentRepository.serialize(selected),
    accessRestricted,
    standings,
    teamStats,
    playerStats,
    auditLog:
      viewerRole === "SPECTATOR"
        ? []
        : container.auditService.getTournamentHistory(selected.id),
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tournamentId = searchParams.get("tournamentId") ?? undefined;
  const role = (searchParams.get("role") as UserRole | null) ?? "ORGANIZER";

  try {
    return NextResponse.json(serializeView(tournamentId, role));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error inesperado.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  const container = getMdgtyedContainer();

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");
    const role = (body.role as UserRole) ?? "ORGANIZER";
    const actor = String(body.actor ?? "Usuario MDGTYED");
    const tournamentId = body.tournamentId ? String(body.tournamentId) : undefined;

    switch (action) {
      case "CREATE_TOURNAMENT": {
        const disciplineId: DisciplineId =
          (body.disciplineId as DisciplineId | undefined) ??
          modalityToDisciplineId((body.modality as SportModality | undefined) ?? "FOOTBALL");
        const meta = DISCIPLINE_CATALOG[disciplineId];
        const category =
          (body.category as DisciplineCategory | undefined) ?? meta.category;
        const seriesFormat =
          (body.seriesFormat as SeriesFormat | undefined) ?? meta.defaultSeriesFormat;
        const initialParticipantsRaw = Array.isArray(body.initialParticipants)
          ? (body.initialParticipants as Array<{
              id?: string;
              name: string;
              shortName?: string;
              players?: string[];
            }>)
          : [];

        const initialParticipants = initialParticipantsRaw.map((item, idx) => {
          const pId =
            item.id || `prt_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
          const players = (item.players ?? []).map(
            (plName, pIdx) =>
              new Player({
                id: `${pId}_p${pIdx + 1}`,
                name: plName,
                participantId: pId,
                ign: category === "ESPORTS" ? plName : undefined,
              })
          );
          return new Participant({
            id: pId,
            name: item.name,
            shortName: item.shortName,
            players,
          });
        });

        const tournament = container.tournamentService.createTournament(
          {
            name: String(body.name ?? ""),
            organizer: String(body.organizer ?? actor),
            isPublished: Boolean(body.isPublished),
            category,
            disciplineId,
            format: body.format as TournamentFormat,
            seriesFormat,
            maxParticipants: Number(body.maxParticipants ?? 8),
            minParticipants: body.minParticipants
              ? Number(body.minParticipants)
              : undefined,
            groupsCount: body.groupsCount ? Number(body.groupsCount) : undefined,
            phases: (body.phases as TournamentPhaseConfig[] | undefined) ?? undefined,
            scoringStrategyKey: body.scoringStrategyKey as ScoringStrategyKey,
            tieBreakOrder: (body.tieBreakOrder as TieBreakStrategyKey[]) ?? [],
            statisticsStrategyKey: body.statisticsStrategyKey as
              | StatisticsStrategyKey
              | undefined,
            initialParticipants,
          },
          actor,
          role
        );

        return NextResponse.json(serializeView(tournament.id, role));
      }

      case "OPEN_REGISTRATION": {
        container.participantService.openRegistration(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "CLOSE_REGISTRATION": {
        container.participantService.closeRegistration(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "REOPEN_REGISTRATION": {
        container.participantService.reopenRegistration(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "SEED_DEMO_PARTICIPANTS": {
        container.participantService.seedDemoParticipants(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "REGISTER_PARTICIPANT": {
        const pId = String(
          body.participantId || `prt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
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
            })
        );
        const participant = new Participant({
          id: pId,
          name: pName,
          shortName: body.shortName ? String(body.shortName) : undefined,
          players,
        });
        container.participantService.registerParticipant(
          tournamentId!,
          participant,
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "REMOVE_PARTICIPANT": {
        container.participantService.removeParticipant(
          tournamentId!,
          String(body.participantId),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "GENERATE_FIXTURE": {
        container.participantService.generateFixture(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "GENERATE_SWISS_ROUND": {
        container.participantService.generateSwissNextRound(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "START_TOURNAMENT": {
        container.participantService.startTournament(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "PAUSE_TOURNAMENT": {
        container.participantService.pauseTournament(
          tournamentId!,
          actor,
          role,
          String(body.reason ?? "Pausa solicitada desde panel")
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "RESUME_TOURNAMENT": {
        container.participantService.resumeTournament(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "FINALIZE_TOURNAMENT": {
        container.participantService.finalizeTournament(tournamentId!, actor, role);
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "TOGGLE_PUBLISH": {
        container.participantService.setPublished(
          tournamentId!,
          Boolean(body.isPublished),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "START_MATCH": {
        container.scoreService.startMatch(
          tournamentId!,
          String(body.matchId),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "HALFTIME_MATCH": {
        container.scoreService.setHalftime(
          tournamentId!,
          String(body.matchId),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "RESUME_MATCH": {
        container.scoreService.resumeMatch(
          tournamentId!,
          String(body.matchId),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "SUSPEND_MATCH": {
        container.scoreService.suspendMatch(
          tournamentId!,
          String(body.matchId),
          String(body.reason ?? "Suspensión operativa"),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "RECOVER_MATCH": {
        container.scoreService.recoverMatch(
          tournamentId!,
          String(body.matchId),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "UPDATE_SCORE": {
        const score = body.score as Omit<MatchScore, "isOfficial">;
        container.scoreService.updateProvisionalScore(
          tournamentId!,
          String(body.matchId),
          score,
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "FINISH_MATCH": {
        const finalScore = body.score as Omit<MatchScore, "isOfficial"> | undefined;
        container.scoreService.finishMatch(
          tournamentId!,
          String(body.matchId),
          actor,
          role,
          finalScore
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "CORRECT_SCORE": {
        const score = body.score as Omit<MatchScore, "isOfficial">;
        container.scoreService.correctOfficialScore(
          tournamentId!,
          String(body.matchId),
          score,
          String(body.reason ?? ""),
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "REGISTER_EVENT": {
        container.eventService.registerEvent(
          {
            tournamentId: tournamentId!,
            matchId: String(body.matchId),
            participantId: String(body.participantId),
            playerId: body.playerId ? String(body.playerId) : undefined,
            type: body.eventType as MatchEventType,
            minuteOrPeriod: Number(body.minuteOrPeriod ?? 1),
            value: body.value ? Number(body.value) : 1,
          },
          actor,
          role
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      case "PREVIEW_RULES": {
        const preview = container.rulesService.previewRuleChange(tournamentId!, {
          scoringStrategyKey: body.scoringStrategyKey as ScoringStrategyKey | undefined,
          tieBreakOrder: body.tieBreakOrder as TieBreakStrategyKey[] | undefined,
        });
        return NextResponse.json({ preview });
      }

      case "APPLY_RULES": {
        container.rulesService.applyRuleChange(
          tournamentId!,
          {
            scoringStrategyKey: body.scoringStrategyKey as ScoringStrategyKey | undefined,
            tieBreakOrder: body.tieBreakOrder as TieBreakStrategyKey[] | undefined,
          },
          actor,
          role,
          String(body.reason ?? "Actualización de estrategias")
        );
        return NextResponse.json(serializeView(tournamentId, role));
      }

      default:
        return NextResponse.json({ error: `Acción no soportada: ${action}` }, { status: 400 });
    }
  } catch (error) {
    const status =
      error instanceof DomainError && error.code === "AUTHORIZATION_ERROR" ? 403 : 400;
    const message = error instanceof Error ? error.message : "Error al procesar la operación.";
    return NextResponse.json({ error: message }, { status });
  }
}

import { describe, expect, it } from "vitest";
import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { ScoreService } from "@/application/services/ScoreService";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  ConcurrencyConflictError,
  InvalidStateTransitionError,
  ValidationError,
} from "@/domain/errors/DomainError";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";

function createStartedLeague() {
  const tournamentRepo = new InMemoryTournamentRepository();
  const auditRepo = new InMemoryAuditRepository();
  const auditService = new AuditLogService(auditRepo);
  const participantService = new ParticipantService(tournamentRepo, auditService);
  const scoreService = new ScoreService(tournamentRepo, auditService);
  const eventService = new EventService(tournamentRepo, auditService);

  const tournament = new TournamentBuilder()
    .setId("trn_state")
    .setName("Torneo State")
    .setModality("FOOTBALL")
    .setFormat("LEAGUE")
    .setCapacity(2, 4)
    .setPhases([{ id: "p1", name: "Liga", type: "LEAGUE" }])
    .setScoringStrategy("FOOTBALL_3_1_0")
    .setTieBreakOrder(["GOAL_DIFFERENCE"])
    .build();

  tournamentRepo.save(tournament);
  participantService.openRegistration("trn_state", "Org", "ORGANIZER");
  participantService.registerParticipant(
    "trn_state",
    new Participant({
      id: "eq_1",
      name: "Equipo 1",
      players: [new Player({ id: "pl_1", name: "Jugador 1", participantId: "eq_1" })],
    }),
    "Org",
    "ORGANIZER"
  );
  participantService.registerParticipant(
    "trn_state",
    new Participant({
      id: "eq_2",
      name: "Equipo 2",
      players: [new Player({ id: "pl_2", name: "Jugador 2", participantId: "eq_2" })],
    }),
    "Org",
    "ORGANIZER"
  );
  participantService.closeRegistration("trn_state", "Org", "ORGANIZER");
  participantService.generateFixture("trn_state", "Org", "ORGANIZER");
  const started = participantService.startTournament("trn_state", "Org", "ORGANIZER");

  return {
    tournamentRepo,
    auditRepo,
    auditService,
    participantService,
    scoreService,
    eventService,
    matchId: started.getMatches()[0]!.id,
  };
}

describe("Patrón State en Torneo y Partido (CP-05, CP-06, CP-12, CP-13, CP-15, CP-16)", () => {
  it("CP-05: Inicio de partido en torneo Pausado es rechazado", () => {
    const { participantService, scoreService, matchId } = createStartedLeague();
    participantService.pauseTournament("trn_state", "Org", "ORGANIZER", "Lluvia");

    expect(() =>
      scoreService.startMatch("trn_state", matchId, "Árbitro", "REFEREE")
    ).toThrow(InvalidStateTransitionError);
  });

  it("CP-06: Marcador negativo es rechazado sin modificar resultado oficial", () => {
    const { scoreService, matchId } = createStartedLeague();
    scoreService.startMatch("trn_state", matchId, "Árbitro", "REFEREE");

    expect(() =>
      scoreService.updateProvisionalScore(
        "trn_state",
        matchId,
        { home: -1, away: 2 },
        "Árbitro",
        "REFEREE"
      )
    ).toThrow(ValidationError);
  });

  it("Flujo completo de partido: En Vivo -> Entretiempo -> Reanudar -> Suspendido -> Recuperar (estado previo) -> Finalizado", () => {
    const { tournamentRepo, scoreService, eventService, matchId } = createStartedLeague();

    scoreService.startMatch("trn_state", matchId, "Árbitro", "REFEREE");
    scoreService.setHalftime("trn_state", matchId, "Árbitro", "REFEREE");
    scoreService.suspendMatch("trn_state", matchId, "Falla eléctrica", "Árbitro", "REFEREE");

    let current = tournamentRepo.findById("trn_state")!.getMatchById(matchId)!;
    expect(current.getStatus()).toBe("SUSPENDED");

    // recover() debe restaurar HALFTIME exactamente
    scoreService.recoverMatch("trn_state", matchId, "Árbitro", "REFEREE");
    current = tournamentRepo.findById("trn_state")!.getMatchById(matchId)!;
    expect(current.getStatus()).toBe("HALFTIME");

    scoreService.resumeMatch("trn_state", matchId, "Árbitro", "REFEREE");
    eventService.registerEvent(
      {
        tournamentId: "trn_state",
        matchId,
        participantId: "eq_1",
        playerId: "pl_1",
        type: "GOAL",
        minuteOrPeriod: 55,
      },
      "Árbitro",
      "REFEREE"
    );

    // Evento incompatible o de jugador ajeno debe rechazarse
    expect(() =>
      eventService.registerEvent(
        {
          tournamentId: "trn_state",
          matchId,
          participantId: "eq_1",
          playerId: "pl_2",
          type: "GOAL",
          minuteOrPeriod: 60,
        },
        "Árbitro",
        "REFEREE"
      )
    ).toThrow(ValidationError);

    scoreService.finishMatch("trn_state", matchId, "Árbitro", "REFEREE", { home: 1, away: 0 });

    // Partido finalizado no se puede reiniciar
    expect(() =>
      scoreService.startMatch("trn_state", matchId, "Árbitro", "REFEREE")
    ).toThrow(InvalidStateTransitionError);
  });

  it("CP-12 y CP-13: Rechaza finalización con partidos pendientes y bloquea modificaciones tras finalizar", () => {
    const { participantService, scoreService, matchId } = createStartedLeague();

    // CP-12: partido aún Programado
    expect(() =>
      participantService.finalizeTournament("trn_state", "Org", "ORGANIZER")
    ).toThrow(InvalidStateTransitionError);

    scoreService.startMatch("trn_state", matchId, "Árbitro", "REFEREE");
    scoreService.finishMatch("trn_state", matchId, "Árbitro", "REFEREE", { home: 2, away: 0 });
    const finalized = participantService.finalizeTournament("trn_state", "Org", "ORGANIZER");
    expect(finalized.getStatus()).toBe("FINALIZED");

    // CP-13: torneo Finalizado es inmutable
    expect(() =>
      participantService.pauseTournament("trn_state", "Org", "ORGANIZER", "Intento inválido")
    ).toThrow(InvalidStateTransitionError);
    expect(() =>
      scoreService.correctOfficialScore(
        "trn_state",
        matchId,
        { home: 3, away: 0 },
        "Cambio post cierre",
        "Org",
        "ORGANIZER"
      )
    ).toThrow(InvalidStateTransitionError);
  });

  it("CP-15: Consulta después de reiniciar conserva torneos, participantes, partidos y eventos", () => {
    const { tournamentRepo, scoreService, eventService, matchId } = createStartedLeague();
    scoreService.startMatch("trn_state", matchId, "Árbitro", "REFEREE");
    eventService.registerEvent(
      {
        tournamentId: "trn_state",
        matchId,
        participantId: "eq_1",
        playerId: "pl_1",
        type: "GOAL",
        minuteOrPeriod: 12,
      },
      "Árbitro",
      "REFEREE"
    );
    scoreService.finishMatch("trn_state", matchId, "Árbitro", "REFEREE", { home: 1, away: 0 });

    const snapshot = tournamentRepo.exportSnapshot();
    const freshRepo = new InMemoryTournamentRepository();
    freshRepo.importSnapshot(snapshot);

    const restored = freshRepo.findById("trn_state");
    expect(restored).toBeDefined();
    expect(restored!.getStatus()).toBe("IN_PROGRESS");
    expect(restored!.getParticipants()).toHaveLength(2);
    expect(restored!.getMatchById(matchId)!.getScore()).toEqual({
      home: 1,
      away: 0,
      isOfficial: true,
    });
    expect(restored!.getMatchById(matchId)!.getEvents()).toHaveLength(1);
  });

  it("CP-16: Modificaciones concurrentes sobre versión anterior son rechazadas", () => {
    const { tournamentRepo, participantService } = createStartedLeague();
    const staleVersion = tournamentRepo.findById("trn_state")!.version;

    participantService.pauseTournament("trn_state", "Org", "ORGANIZER", "Primera operación");

    expect(() =>
      participantService.resumeTournament("trn_state", "Org", "ORGANIZER", staleVersion)
    ).toThrow(ConcurrencyConflictError);
  });
});

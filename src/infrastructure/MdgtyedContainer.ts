import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { RulesService } from "@/application/services/RulesService";
import { ScoreService } from "@/application/services/ScoreService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";

export interface MdgtyedContainer {
  tournamentRepo: InMemoryTournamentRepository;
  auditRepo: InMemoryAuditRepository;
  auditService: AuditLogService;
  standingsEngine: StandingsEngine;
  participantService: ParticipantService;
  scoreService: ScoreService;
  eventService: EventService;
  rulesService: RulesService;
}

declare global {
  var __mdgtyedContainer: MdgtyedContainer | undefined;
}

function seedDemoTournament(container: MdgtyedContainer): void {
  const demoId = "trn_copa_iuc_2026";
  if (container.tournamentRepo.findById(demoId)) return;

  const builder = new TournamentBuilder();
  const tournament = builder
    .setId(demoId)
    .setName("Copa Universitaria IUC 2026")
    .setModality("FOOTBALL")
    .setFormat("LEAGUE")
    .setCapacity(4, 8)
    .setPhases([{ id: "phase_league", name: "Fase Única", type: "LEAGUE", doubleRoundRobin: false }])
    .setScoringStrategy("FOOTBALL_3_1_0")
    .setTieBreakOrder(["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR", "FAIR_PLAY"])
    .setPublished(true)
    .build();

  container.tournamentRepo.save(tournament);
  container.auditService.record({
    tournamentId: demoId,
    entityType: "TOURNAMENT",
    entityId: demoId,
    action: "BUILD_TOURNAMENT",
    actor: "Juan Carvajal (Organizador)",
    role: "ORGANIZER",
    reason: "Creación inicial de torneo de demostración mediante TournamentBuilder",
  });

  container.participantService.openRegistration(demoId, "Juan Carvajal", "ORGANIZER");

  const teams = [
    { id: "eq_ing", name: "Ingeniería FC", shortName: "ING", players: ["Carlos Ruiz", "Mateo Díaz"] },
    { id: "eq_arq", name: "Arquitectura SC", shortName: "ARQ", players: ["Luis Mora", "Sofía Gómez"] },
    { id: "eq_der", name: "Derecho United", shortName: "DER", players: ["Andrés Pérez", "Julián Vega"] },
    { id: "eq_adm", name: "Administración Athletic", shortName: "ADM", players: ["Camila Rojas", "David León"] },
  ];

  teams.forEach((team, idx) => {
    const players = team.players.map(
      (playerName, pIdx) =>
        new Player({
          id: `${team.id}_p${pIdx + 1}`,
          name: playerName,
          participantId: team.id,
          number: (idx + 1) * 10 + pIdx + 1,
        })
    );
    container.participantService.registerParticipant(
      demoId,
      new Participant({ id: team.id, name: team.name, shortName: team.shortName, players }),
      "Juan Carvajal",
      "ORGANIZER"
    );
  });

  container.participantService.closeRegistration(demoId, "Juan Carvajal", "ORGANIZER");
  container.participantService.generateFixture(demoId, "Juan Carvajal", "ORGANIZER");
  container.participantService.startTournament(demoId, "Juan Carvajal", "ORGANIZER");

  const created = container.tournamentRepo.findById(demoId)!;
  const firstMatch = created.getMatches()[0];
  if (firstMatch) {
    container.scoreService.startMatch(demoId, firstMatch.id, "Árbitro Central", "REFEREE");
    container.eventService.registerEvent(
      {
        tournamentId: demoId,
        matchId: firstMatch.id,
        participantId: firstMatch.homeParticipantId!,
        playerId: `${firstMatch.homeParticipantId!}_p1`,
        type: "GOAL",
        minuteOrPeriod: 23,
      },
      "Árbitro Central",
      "REFEREE"
    );
    container.eventService.registerEvent(
      {
        tournamentId: demoId,
        matchId: firstMatch.id,
        participantId: firstMatch.homeParticipantId!,
        playerId: `${firstMatch.homeParticipantId!}_p2`,
        type: "GOAL",
        minuteOrPeriod: 68,
      },
      "Árbitro Central",
      "REFEREE"
    );
    container.scoreService.finishMatch(
      demoId,
      firstMatch.id,
      "Árbitro Central",
      "REFEREE",
      { home: 2, away: 1 }
    );
  }
}

export function getMdgtyedContainer(): MdgtyedContainer {
  if (!globalThis.__mdgtyedContainer) {
    const tournamentRepo = new InMemoryTournamentRepository();
    const auditRepo = new InMemoryAuditRepository();
    const auditService = new AuditLogService(auditRepo);
    const standingsEngine = new StandingsEngine();
    const participantService = new ParticipantService(tournamentRepo, auditService);
    const scoreService = new ScoreService(tournamentRepo, auditService);
    const eventService = new EventService(tournamentRepo, auditService);
    const rulesService = new RulesService(tournamentRepo, standingsEngine, auditService);

    const container: MdgtyedContainer = {
      tournamentRepo,
      auditRepo,
      auditService,
      standingsEngine,
      participantService,
      scoreService,
      eventService,
      rulesService,
    };
    seedDemoTournament(container);
    globalThis.__mdgtyedContainer = container;
  }
  return globalThis.__mdgtyedContainer;
}

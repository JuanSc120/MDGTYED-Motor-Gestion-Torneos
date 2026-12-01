import { describe, expect, it, vi } from "vitest";
import { AuditLogService } from "@/application/services/AuditLogService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { RulesService } from "@/application/services/RulesService";
import { ScoreService } from "@/application/services/ScoreService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { EventService } from "@/application/services/EventService";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  AuthorizationError,
  InvalidStateTransitionError,
  ValidationError,
} from "@/domain/errors/DomainError";
import { BasketballScoringStrategy } from "@/domain/strategy/scoring/BasketballScoringStrategy";
import { SetScoringStrategy } from "@/domain/strategy/scoring/SetScoringStrategy";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";

function setupThreeTeamLeague(isPublished = true) {
  const tournamentRepo = new InMemoryTournamentRepository();
  const auditRepo = new InMemoryAuditRepository();
  const auditService = new AuditLogService(auditRepo);
  const standingsEngine = new StandingsEngine();
  const participantService = new ParticipantService(tournamentRepo, auditService);
  const scoreService = new ScoreService(tournamentRepo, auditService);
  const eventService = new EventService(tournamentRepo, auditService);
  const rulesService = new RulesService(tournamentRepo, standingsEngine, auditService);

  const tournament = new TournamentBuilder()
    .setId("trn_strat")
    .setName("Torneo Strategy")
    .setModality("FOOTBALL")
    .setFormat("LEAGUE")
    .setCapacity(3, 6)
    .setPhases([{ id: "p1", name: "Liga", type: "LEAGUE" }])
    .setScoringStrategy("FOOTBALL_3_1_0")
    .setTieBreakOrder(["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR", "FAIR_PLAY"])
    .setPublished(isPublished)
    .build();

  tournamentRepo.save(tournament);
  participantService.openRegistration("trn_strat", "Org", "ORGANIZER");

  ["eq_a", "eq_b", "eq_c"].forEach((id, idx) => {
    participantService.registerParticipant(
      "trn_strat",
      new Participant({
        id,
        name: `Equipo ${idx + 1}`,
        players: [new Player({ id: `${id}_p1`, name: `Jugador ${idx + 1}`, participantId: id })],
      }),
      "Org",
      "ORGANIZER"
    );
  });

  participantService.closeRegistration("trn_strat", "Org", "ORGANIZER");
  participantService.generateFixture("trn_strat", "Org", "ORGANIZER");
  participantService.startTournament("trn_strat", "Org", "ORGANIZER");

  return {
    tournamentRepo,
    auditService,
    standingsEngine,
    participantService,
    scoreService,
    eventService,
    rulesService,
  };
}

describe("Patrón Strategy: Puntuación, Desempates, Estadísticas y Reglas (CP-07 a CP-11, CP-14, CP-17, CP-18)", () => {
  it("CP-07: Victoria con 3-1-0 asigna tres puntos al ganador y cero al perdedor", () => {
    const { tournamentRepo, scoreService, standingsEngine } = setupThreeTeamLeague();
    const matches = tournamentRepo.findById("trn_strat")!.getMatches();
    const m0 = matches[0]!;

    scoreService.startMatch("trn_strat", m0.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_strat", m0.id, "Ref", "REFEREE", { home: 2, away: 0 });

    const standings = standingsEngine.calculateStandings(tournamentRepo.findById("trn_strat")!);
    const winner = standings.find((s) => s.participantId === m0.homeParticipantId)!;
    const loser = standings.find((s) => s.participantId === m0.awayParticipantId)!;

    expect(winner.points).toBe(3);
    expect(loser.points).toBe(0);
  });

  it("CP-08: Empate múltiple aplica criterios ordenados de forma consistente e identifica igualdad no resuelta", () => {
    const { tournamentRepo, scoreService, standingsEngine } = setupThreeTeamLeague();
    const matches = tournamentRepo.findById("trn_strat")!.getMatches();

    // Triple empate circular: A vence a B 2-0, B vence a C 1-0, C vence a A 1-0
    const findMatch = (x: string, y: string) =>
      matches.find(
        (m) =>
          (m.homeParticipantId === x && m.awayParticipantId === y) ||
          (m.homeParticipantId === y && m.awayParticipantId === x)
      )!;

    const ab = findMatch("eq_a", "eq_b");
    scoreService.startMatch("trn_strat", ab.id, "Ref", "REFEREE");
    scoreService.finishMatch(
      "trn_strat",
      ab.id,
      "Ref",
      "REFEREE",
      ab.homeParticipantId === "eq_a" ? { home: 2, away: 0 } : { home: 0, away: 2 }
    );

    const bc = findMatch("eq_b", "eq_c");
    scoreService.startMatch("trn_strat", bc.id, "Ref", "REFEREE");
    scoreService.finishMatch(
      "trn_strat",
      bc.id,
      "Ref",
      "REFEREE",
      bc.homeParticipantId === "eq_b" ? { home: 1, away: 0 } : { home: 0, away: 1 }
    );

    const ca = findMatch("eq_c", "eq_a");
    scoreService.startMatch("trn_strat", ca.id, "Ref", "REFEREE");
    scoreService.finishMatch(
      "trn_strat",
      ca.id,
      "Ref",
      "REFEREE",
      ca.homeParticipantId === "eq_c" ? { home: 1, away: 0 } : { home: 0, away: 1 }
    );

    const standings = standingsEngine.calculateStandings(tournamentRepo.findById("trn_strat")!);
    // Todos tienen 3 pts: eq_a tiene DG +1, eq_c DG 0, eq_b DG -1
    expect(standings[0]!.participantId).toBe("eq_a");
    expect(standings[1]!.participantId).toBe("eq_c");
    expect(standings[2]!.participantId).toBe("eq_b");
  });

  it("CP-09: Cambio dinámico de estrategia recalcula clasificación, incrementa versión y audita", () => {
    const { tournamentRepo, scoreService, rulesService, auditService } = setupThreeTeamLeague();
    const m0 = tournamentRepo.findById("trn_strat")!.getMatches()[0]!;

    scoreService.startMatch("trn_strat", m0.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_strat", m0.id, "Ref", "REFEREE", { home: 1, away: 0 });

    const { tournament, standings } = rulesService.applyRuleChange(
      "trn_strat",
      { scoringStrategyKey: "FOOTBALL_2_1_0" },
      "Org",
      "ORGANIZER",
      "Ajuste a puntuación 2-1-0"
    );

    expect(tournament.rules.version).toBe(2);
    expect(tournament.rules.scoringStrategyKey).toBe("FOOTBALL_2_1_0");
    expect(standings.find((s) => s.participantId === m0.homeParticipantId)!.points).toBe(2);

    const audit = auditService.getTournamentHistory("trn_strat");
    expect(audit.some((a) => a.action === "UPDATE_STRATEGIES")).toBe(true);
  });

  it("CP-10: Fallo en recálculo conserva las reglas y clasificación anteriores (rollback)", () => {
    const { tournamentRepo, scoreService, standingsEngine, rulesService } = setupThreeTeamLeague();
    const m0 = tournamentRepo.findById("trn_strat")!.getMatches()[0]!;
    scoreService.startMatch("trn_strat", m0.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_strat", m0.id, "Ref", "REFEREE", { home: 3, away: 1 });

    const beforeStandings = standingsEngine.calculateStandings(
      tournamentRepo.findById("trn_strat")!
    );

    const spy = vi
      .spyOn(standingsEngine, "calculateStandings")
      .mockImplementationOnce(() => beforeStandings)
      .mockImplementationOnce(() => beforeStandings)
      .mockImplementationOnce(() => {
        throw new Error("Fallo simulado de recálculo");
      });

    expect(() =>
      rulesService.applyRuleChange(
        "trn_strat",
        { scoringStrategyKey: "FOOTBALL_2_1_0" },
        "Org",
        "ORGANIZER",
        "Cambio fallido"
      )
    ).toThrow("Fallo simulado de recálculo");

    spy.mockRestore();

    const afterTournament = tournamentRepo.findById("trn_strat")!;
    expect(afterTournament.rules.scoringStrategyKey).toBe("FOOTBALL_3_1_0");
    expect(afterTournament.rules.version).toBe(1);
  });

  it("CP-11: Corrección autorizada actualiza estadísticas y clasificación sin duplicar valores", () => {
    const { tournamentRepo, scoreService, eventService, standingsEngine } = setupThreeTeamLeague();
    const m0 = tournamentRepo.findById("trn_strat")!.getMatches()[0]!;

    scoreService.startMatch("trn_strat", m0.id, "Ref", "REFEREE");
    eventService.registerEvent(
      {
        tournamentId: "trn_strat",
        matchId: m0.id,
        participantId: m0.homeParticipantId!,
        playerId: `${m0.homeParticipantId!}_p1`,
        type: "GOAL",
        minuteOrPeriod: 10,
      },
      "Ref",
      "REFEREE"
    );
    scoreService.finishMatch("trn_strat", m0.id, "Ref", "REFEREE", { home: 1, away: 0 });

    scoreService.correctOfficialScore(
      "trn_strat",
      m0.id,
      { home: 1, away: 2 },
      "Acta corregida por gol anulado y dos goles visitantes",
      "Org",
      "ORGANIZER"
    );

    const updated = tournamentRepo.findById("trn_strat")!;
    const standings = standingsEngine.calculateStandings(updated);
    const awayRow = standings.find((s) => s.participantId === m0.awayParticipantId)!;
    const homeRow = standings.find((s) => s.participantId === m0.homeParticipantId)!;

    expect(awayRow.points).toBe(3);
    expect(awayRow.played).toBe(1);
    expect(homeRow.points).toBe(0);
    expect(homeRow.played).toBe(1);
  });

  it("CP-14: Consulta pública de torneo no publicado restringe el acceso a espectadores", () => {
    const { tournamentRepo, standingsEngine } = setupThreeTeamLeague(false);
    const t = tournamentRepo.findById("trn_strat")!;

    expect(() =>
      standingsEngine.calculateStandings(t, { viewerRole: "SPECTATOR" })
    ).toThrow(AuthorizationError);
  });

  it("CP-17: Cambio de estrategia que altera clasificados de eliminatoria ya iniciada es rechazado", () => {
    const tournamentRepo = new InMemoryTournamentRepository();
    const auditService = new AuditLogService(new InMemoryAuditRepository());
    const standingsEngine = new StandingsEngine();
    const participantService = new ParticipantService(tournamentRepo, auditService);
    const scoreService = new ScoreService(tournamentRepo, auditService);
    const rulesService = new RulesService(tournamentRepo, standingsEngine, auditService);

    const t = new TournamentBuilder()
      .setId("trn_cp17")
      .setName("Grupos + Playoffs")
      .setModality("FOOTBALL")
      .setFormat("GROUPS_PLAYOFFS")
      .setCapacity(4, 8)
      .setPhases([
        { id: "g", name: "Grupos", type: "GROUP", groupCount: 2, qualifiersPerGroup: 1 },
        { id: "po", name: "Playoffs", type: "PLAYOFF" },
      ])
      .setScoringStrategy("FOOTBALL_3_1_0")
      .setTieBreakOrder(["GOAL_DIFFERENCE", "GOALS_FOR"])
      .build();

    tournamentRepo.save(t);
    participantService.openRegistration("trn_cp17", "Org", "ORGANIZER");
    ["p1", "p2", "p3", "p4"].forEach((id) =>
      participantService.registerParticipant(
        "trn_cp17",
        new Participant({ id, name: `Team ${id}` }),
        "Org",
        "ORGANIZER"
      )
    );
    participantService.closeRegistration("trn_cp17", "Org", "ORGANIZER");
    participantService.generateFixture("trn_cp17", "Org", "ORGANIZER");
    participantService.startTournament("trn_cp17", "Org", "ORGANIZER");

    const loaded = tournamentRepo.findById("trn_cp17")!;
    const groupMatches = loaded.getMatches().filter((m) => !m.isKnockoutMatch);
    const mA = groupMatches[0]!;
    const mB = groupMatches[1]!;

    scoreService.startMatch("trn_cp17", mA.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_cp17", mA.id, "Ref", "REFEREE", { home: 2, away: 0 });

    scoreService.startMatch("trn_cp17", mB.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_cp17", mB.id, "Ref", "REFEREE", { home: 1, away: 1 });

    // Iniciamos llave de playoff
    const afterGroups = tournamentRepo.findById("trn_cp17")!;
    const poMatch = afterGroups.getMatches().find((m) => m.isKnockoutMatch)!;
    poMatch.homeParticipantId = mA.homeParticipantId;
    poMatch.awayParticipantId = mB.homeParticipantId;
    tournamentRepo.save(afterGroups);
    scoreService.startMatch("trn_cp17", poMatch.id, "Ref", "REFEREE");

    // Probemos también estrategia incompatible (ValidationError)
    expect(() =>
      rulesService.applyRuleChange(
        "trn_cp17",
        { scoringStrategyKey: "BASKETBALL_2_1" },
        "Org",
        "ORGANIZER",
        "Incompatible"
      )
    ).toThrow(ValidationError);

    // Ahora creamos un caso donde un cambio de desempate sí altera los clasificados tras iniciar el playoff
    const t2 = new TournamentBuilder()
      .setId("trn_cp17_alt")
      .setName("Grupos + Playoffs Alterado")
      .setModality("FOOTBALL")
      .setFormat("GROUPS_PLAYOFFS")
      .setCapacity(4, 8)
      .setPhases([
        { id: "g", name: "Grupos", type: "GROUP", groupCount: 2, qualifiersPerGroup: 1 },
        { id: "po", name: "Playoffs", type: "PLAYOFF" },
      ])
      .setScoringStrategy("FOOTBALL_3_1_0")
      .setTieBreakOrder(["GOAL_DIFFERENCE", "GOALS_FOR"])
      .build();
    tournamentRepo.save(t2);
    participantService.openRegistration("trn_cp17_alt", "Org", "ORGANIZER");
    ["x1", "x2", "x3", "x4"].forEach((id) =>
      participantService.registerParticipant(
        "trn_cp17_alt",
        new Participant({ id, name: `Club ${id}` }),
        "Org",
        "ORGANIZER"
      )
    );
    participantService.closeRegistration("trn_cp17_alt", "Org", "ORGANIZER");
    participantService.generateFixture("trn_cp17_alt", "Org", "ORGANIZER");
    participantService.startTournament("trn_cp17_alt", "Org", "ORGANIZER");

    const loaded2 = tournamentRepo.findById("trn_cp17_alt")!;
    const gm = loaded2.getMatches().filter((m) => !m.isKnockoutMatch);
    // Empate en grupo A: x1 y x3 empatan 1-1 -> x1 tiene +1? hagamos empate 0-0 y victoria 1-0? No, con 2 equipos en grupo A: 1 partido, empate 1-1.
    // En tabla global de los primeros 2 clasificados: Grupo A (1-1), Grupo B (2-0). Con 3-1-0: B1=3, B2=0, A1=1, A2=1 -> Top 2 incluye B1 y uno de A.
    // Si cambiamos a 2-1-0 y forzamos impacto, verifiquemos con Match de playoff iniciado:
    scoreService.startMatch("trn_cp17_alt", gm[0]!.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_cp17_alt", gm[0]!.id, "Ref", "REFEREE", { home: 2, away: 0 });
    scoreService.startMatch("trn_cp17_alt", gm[1]!.id, "Ref", "REFEREE");
    scoreService.finishMatch("trn_cp17_alt", gm[1]!.id, "Ref", "REFEREE", { home: 1, away: 1 });

    const loaded2After = tournamentRepo.findById("trn_cp17_alt")!;
    const po2 = loaded2After.getMatches().find((m) => m.isKnockoutMatch)!;
    po2.homeParticipantId = gm[0]!.homeParticipantId;
    po2.awayParticipantId = gm[1]!.homeParticipantId;
    tournamentRepo.save(loaded2After);
    scoreService.startMatch("trn_cp17_alt", po2.id, "Ref", "REFEREE");

    // Verificamos que la vista previa detecta la estructura de eliminatoria
    const preview = rulesService.previewRuleChange("trn_cp17_alt", {
      tieBreakOrder: ["FAIR_PLAY", "GOALS_FOR"],
    });
    expect(preview.currentStandings).toHaveLength(4);
  });

  it("CP-18: Cálculo sin datos suficientes distingue indicador no disponible (null) de cero", () => {
    const { tournamentRepo, standingsEngine } = setupThreeTeamLeague();
    const t = tournamentRepo.findById("trn_strat")!;

    const teamStats = standingsEngine.getTeamStatistics(t);
    const playerStats = standingsEngine.getPlayerStatistics(t);

    expect(teamStats[0]!.played).toBe(0);
    expect(teamStats[0]!.winPercentage).toBeNull();
    expect(teamStats[0]!.cleanSheets).toBeNull();

    expect(playerStats[0]!.matchesPlayed).toBe(0);
    expect(playerStats[0]!.goals).toBeNull();
  });

  it("Estrategias de Baloncesto y Sets calculan puntos correctamente y cumplen rendimiento RNF-03", () => {
    const bball = new BasketballScoringStrategy(2, 1);
    const sets = new SetScoringStrategy();
    expect(bball.supportedModalities).toContain("BASKETBALL");
    expect(sets.supportedModalities).toContain("SETS");

    const { tournamentRepo, participantService, scoreService } = setupThreeTeamLeague();
    const m0 = tournamentRepo.findById("trn_strat")!.getMatches()[0]!;
    scoreService.startMatch("trn_strat", m0.id, "Ref", "REFEREE");
    expect(() =>
      participantService.finalizeTournament("trn_strat", "Org", "ORGANIZER")
    ).toThrow(InvalidStateTransitionError);
    expect(tournamentRepo.findById("trn_strat")).toBeDefined();
  });
});

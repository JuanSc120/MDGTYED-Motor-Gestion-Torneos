import { describe, expect, it } from "vitest";
import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { MatchExecutionService } from "@/application/services/MatchExecutionService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { ScoreService } from "@/application/services/ScoreService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { TournamentService } from "@/application/services/TournamentService";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  AuthorizationError,
  TournamentConfigurationError,
  ValidationError,
} from "@/domain/errors/DomainError";
import { DoubleEliminationGenerator } from "@/domain/fixture/DoubleEliminationGenerator";
import { SwissStageGenerator } from "@/domain/fixture/SwissStageGenerator";
import { EsportsSeriesScoringStrategy } from "@/domain/strategy/scoring/EsportsSeriesScoringStrategy";
import { EsportsStatisticsStrategy } from "@/domain/strategy/statistics/DisciplineStatisticsStrategies";
import { MapDifferentialStrategy } from "@/domain/strategy/tiebreak/MapDifferentialStrategy";
import { RoundDifferentialStrategy } from "@/domain/strategy/tiebreak/RoundDifferentialStrategy";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { buildContainer } from "@/infrastructure/MdgtyedContainer";

describe("Multideporte, Esports, Bo3, Doble Eliminación y KDA", () => {
  it("TournamentBuilder con API fluida completa valida coherencia entre disciplina, series y estrategias", () => {
    const valid = new TournamentBuilder()
      .setId("trn_esports_builder")
      .setBasicInfo("VCT Americas Split", "Riot Games", true)
      .setDiscipline("ESPORTS", "VALORANT")
      .setFormat("DOUBLE_ELIMINATION", "BO3", 8)
      .setScoringStrategy(new EsportsSeriesScoringStrategy("SERIES_WIN"))
      .setTieBreakStrategies([
        new MapDifferentialStrategy(),
        new RoundDifferentialStrategy(),
      ])
      .setStatisticsStrategy(new EsportsStatisticsStrategy())
      .addInitialParticipants([
        new Participant({ id: "t1", name: "Leviatán" }),
        new Participant({ id: "t2", name: "KRÜ Esports" }),
      ])
      .build();

    expect(valid.disciplineId).toBe("VALORANT");
    expect(valid.category).toBe("ESPORTS");
    expect(valid.format).toBe("DOUBLE_ELIMINATION");
    expect(valid.seriesFormat).toBe("BO3");
    expect(valid.getStatus()).toBe("DRAFT");
    expect(valid.getParticipants()).toHaveLength(2);

    // Rechaza múltiples inválidos en Grupos y estrategia de empate en Baloncesto
    expect(() =>
      new TournamentBuilder()
        .setBasicInfo("Torneo Baloncesto Inválido", "Org", false)
        .setDiscipline("TRADITIONAL_SPORT", "BASKETBALL")
        .setFormat("GROUPS_PLAYOFFS", "SINGLE_MATCH", 7, 2)
        .setScoringStrategy("FOOTBALL_3_1_0")
        .setTieBreakStrategies(["GOAL_DIFFERENCE"])
        .build()
    ).toThrow(TournamentConfigurationError);

    // Rechaza Bo3 en Fútbol
    expect(() =>
      new TournamentBuilder()
        .setBasicInfo("Copa Fútbol", "Org", true)
        .setDiscipline("TRADITIONAL_SPORT", "FOOTBALL")
        .setFormat("ROUND_ROBIN", "BO3", 4)
        .setScoringStrategy("FOOTBALL_3_1_0")
        .setTieBreakStrategies(["GOAL_DIFFERENCE"])
        .build()
    ).toThrow(TournamentConfigurationError);
  });

  it("DoubleEliminationGenerator genera Upper Bracket, Lower Bracket y Grand Final con avance automático", () => {
    const participants = Array.from({ length: 8 }, (_, idx) => {
      const id = `team_${idx + 1}`;
      return new Participant({
        id,
        name: `Team ${idx + 1}`,
        players: [new Player({ id: `${id}_p1`, name: `Player ${idx + 1}`, participantId: id })],
      });
    });

    const matches = new DoubleEliminationGenerator().generate({
      tournamentId: "trn_de8",
      participants,
      phases: [{ id: "de", name: "Doble Eliminación", type: "PLAYOFF" }],
      seriesFormat: "BO3",
    });

    const upper = matches.filter((m) => m.bracketSide === "UPPER");
    const lower = matches.filter((m) => m.bracketSide === "LOWER");
    const gf = matches.filter((m) => m.bracketSide === "GRAND_FINAL");

    // 8 equipos: UB = 4 + 2 + 1 = 7; LB = 2 + 2 + 1 + 1 = 6; GF = 1 -> 14 partidos
    expect(upper).toHaveLength(7);
    expect(lower).toHaveLength(6);
    expect(gf).toHaveLength(1);

    // Ejecutar un cruce de Upper Quarterfinals y validar avance de ganador y caída de perdedor
    const repo = new InMemoryTournamentRepository();
    const audit = new AuditLogService(new InMemoryAuditRepository());
    const participantService = new ParticipantService(repo, audit);
    const matchExec = new MatchExecutionService(repo, audit);

    const t = new TournamentBuilder()
      .setId("trn_de_exec")
      .setBasicInfo("Valorant Kickoff", "Org", true)
      .setDiscipline("ESPORTS", "VALORANT")
      .setFormat("DOUBLE_ELIMINATION", "BO3", 8)
      .setScoringStrategy("ESPORTS_SERIES_3_0")
      .setTieBreakStrategies(["MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"])
      .build();
    repo.save(t);

    participantService.openRegistration("trn_de_exec", "Org", "ORGANIZER");
    for (const p of participants) {
      participantService.registerParticipant("trn_de_exec", p, "Org", "ORGANIZER");
    }
    participantService.closeRegistration("trn_de_exec", "Org", "ORGANIZER");
    participantService.generateFixture("trn_de_exec", "Org", "ORGANIZER");
    participantService.startTournament("trn_de_exec", "Org", "ORGANIZER");

    const ubMatch1 = repo
      .findById("trn_de_exec")!
      .getMatches()
      .find((m) => m.bracketSide === "UPPER" && m.round === 1 && m.matchOrder === 1)!;

    const expectedWinner = ubMatch1.homeParticipantId!;
    const expectedLoser = ubMatch1.awayParticipantId!;

    matchExec.startMatch("trn_de_exec", ubMatch1.id, "Admin", "REFEREE");
    matchExec.finishMatch("trn_de_exec", ubMatch1.id, "Admin", "REFEREE", {
      home: 2,
      away: 1,
      periods: [
        { number: 1, label: "Ascent", home: 13, away: 9 },
        { number: 2, label: "Bind", home: 10, away: 13 },
        { number: 3, label: "Haven", home: 13, away: 7 },
      ],
    });

    const updated = repo.findById("trn_de_exec")!;
    const nextUbMatch = updated.getMatchById(ubMatch1.nextWinnerMatchId!)!;
    const nextLbMatch = updated.getMatchById(ubMatch1.nextLoserMatchId!)!;

    expect(nextUbMatch.homeParticipantId).toBe(expectedWinner);
    expect(nextLbMatch.homeParticipantId).toBe(expectedLoser);
  });

  it("Esports Bo3 valida eventos por disciplina, calcula desempate por mapas/rondas y calcula KDA exacto", () => {
    const repo = new InMemoryTournamentRepository();
    const audit = new AuditLogService(new InMemoryAuditRepository());
    const standingsEngine = new StandingsEngine();
    const participantService = new ParticipantService(repo, audit);
    const tournamentService = new TournamentService(repo, participantService, audit);
    const scoreService = new ScoreService(repo, audit);
    const eventService = new EventService(repo, audit);

    const t = tournamentService.createTournament(
      {
        id: "trn_val_kda",
        name: "Liga Valorant Bo3",
        organizer: "Org Esports",
        isPublished: true,
        category: "ESPORTS",
        disciplineId: "VALORANT",
        format: "ROUND_ROBIN",
        seriesFormat: "BO3",
        maxParticipants: 4,
        minParticipants: 3,
        scoringStrategyKey: "ESPORTS_MAP_SPLIT",
        tieBreakOrder: ["MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"],
        openRegistrationImmediately: true,
      },
      "Org",
      "ORGANIZER"
    );

    ["lev", "kru", "sen"].forEach((id, idx) => {
      participantService.registerParticipant(
        t.id,
        new Participant({
          id,
          name: `Clan ${idx + 1}`,
          players: [new Player({ id: `${id}_p1`, name: `Star ${idx + 1}`, participantId: id })],
        }),
        "Org",
        "ORGANIZER"
      );
    });

    participantService.closeRegistration(t.id, "Org", "ORGANIZER");
    participantService.generateFixture(t.id, "Org", "ORGANIZER");
    participantService.startTournament(t.id, "Org", "ORGANIZER");

    const matches = repo.findById(t.id)!.getMatches();
    const m0 = matches[0]!;
    const homeId = m0.homeParticipantId!;
    const awayId = m0.awayParticipantId!;

    scoreService.startMatch(t.id, m0.id, "Admin", "REFEREE");

    // Evento de fútbol debe rechazarse en Valorant
    expect(() =>
      eventService.registerEvent(
        {
          tournamentId: t.id,
          matchId: m0.id,
          participantId: homeId,
          playerId: `${homeId}_p1`,
          type: "YELLOW_CARD",
          minuteOrPeriod: 1,
        },
        "Admin",
        "REFEREE"
      )
    ).toThrow(ValidationError);

    // Registrar K/D/A para home_p1: 24 kills, 12 deaths, 6 assists => (24+6)/12 = 2.50
    eventService.registerEvent(
      {
        tournamentId: t.id,
        matchId: m0.id,
        participantId: homeId,
        playerId: `${homeId}_p1`,
        type: "KILL",
        minuteOrPeriod: 1,
        value: 24,
      },
      "Admin",
      "REFEREE"
    );
    eventService.registerEvent(
      {
        tournamentId: t.id,
        matchId: m0.id,
        participantId: homeId,
        playerId: `${homeId}_p1`,
        type: "DEATH",
        minuteOrPeriod: 1,
        value: 12,
      },
      "Admin",
      "REFEREE"
    );
    eventService.registerEvent(
      {
        tournamentId: t.id,
        matchId: m0.id,
        participantId: homeId,
        playerId: `${homeId}_p1`,
        type: "ASSIST",
        minuteOrPeriod: 1,
        value: 6,
      },
      "Admin",
      "REFEREE"
    );

    // Para away_p1: 10 kills, 0 deaths, 5 assists => (10+5)/max(1,0) = 15.00
    eventService.registerEvent(
      {
        tournamentId: t.id,
        matchId: m0.id,
        participantId: awayId,
        playerId: `${awayId}_p1`,
        type: "KILL",
        minuteOrPeriod: 1,
        value: 10,
      },
      "Admin",
      "REFEREE"
    );
    eventService.registerEvent(
      {
        tournamentId: t.id,
        matchId: m0.id,
        participantId: awayId,
        playerId: `${awayId}_p1`,
        type: "ASSIST",
        minuteOrPeriod: 1,
        value: 5,
      },
      "Admin",
      "REFEREE"
    );

    // Bo3 cerrado (2-1): con ESPORTS_MAP_SPLIT otorga 2 pts ganador, 1 pt perdedor
    scoreService.finishMatch(t.id, m0.id, "Admin", "REFEREE", {
      home: 2,
      away: 1,
      periods: [
        { number: 1, label: "Ascent", home: 13, away: 9 },
        { number: 2, label: "Bind", home: 10, away: 13 },
        { number: 3, label: "Haven", home: 13, away: 7 },
      ],
    });

    const loaded = repo.findById(t.id)!;
    const standings = standingsEngine.calculateStandings(loaded);
    const homeStanding = standings.find((s) => s.participantId === homeId)!;
    const awayStanding = standings.find((s) => s.participantId === awayId)!;

    expect(homeStanding.points).toBe(2);
    expect(awayStanding.points).toBe(1);
    expect(homeStanding.mapDifferential).toBe(1);
    expect(homeStanding.roundDifferential).toBe(7); // (13+10+13) - (9+13+7) = 36 - 29 = +7

    const playerStats = standingsEngine.getPlayerStatistics(loaded);
    const homePlayer = playerStats.find((p) => p.playerId === `${homeId}_p1`)!;
    const awayPlayer = playerStats.find((p) => p.playerId === `${awayId}_p1`)!;

    expect(homePlayer.kills).toBe(24);
    expect(homePlayer.deaths).toBe(12);
    expect(homePlayer.assists).toBe(6);
    expect(homePlayer.kda).toBe(2.5);
    expect(awayPlayer.kda).toBe(15);
  });

  it("SwissStageGenerator empareja rondas sin repetir rivales y SeedDataInitializer precarga 2 torneos", () => {
    const container = buildContainer({ useLocalStorage: false, seed: true });
    const all = container.tournamentService.listTournaments();
    expect(all.length).toBe(2);
    expect(all.some((t) => t.disciplineId === "FOOTBALL")).toBe(true);
    expect(all.some((t) => t.disciplineId === "VALORANT" && t.format === "DOUBLE_ELIMINATION")).toBe(
      true
    );

    // Formato Suizo con 4 equipos
    const swissParticipants = ["s1", "s2", "s3", "s4"].map(
      (id) => new Participant({ id, name: `Swiss ${id}` })
    );
    const swissGen = new SwissStageGenerator();
    const r1 = swissGen.generate({
      tournamentId: "trn_swiss",
      participants: swissParticipants,
      phases: [{ id: "sw", name: "Suizo", type: "SWISS" }],
      seriesFormat: "BO1",
    });
    expect(r1).toHaveLength(2);
    expect(r1[0]!.homeParticipantId).not.toBe(r1[0]!.awayParticipantId);
  });

  it("Branding de escudos, disciplineConfig, gestión de Roster y control RBAC funcionan integralmente", () => {
    const container = buildContainer({ useLocalStorage: false, seed: false });

    // RBAC: Espectador o Planillero no pueden crear torneos
    expect(() =>
      container.tournamentService.createTournament(
        {
          name: "Intento no autorizado",
          organizer: "Espectador",
          isPublished: true,
          category: "ESPORTS",
          disciplineId: "CS2",
          format: "SINGLE_ELIMINATION",
          seriesFormat: "BO3",
          maxParticipants: 4,
          scoringStrategyKey: "ESPORTS_SERIES_3_0",
          tieBreakOrder: ["HEAD_TO_HEAD"],
        },
        "Viewer",
        "SPECTATOR"
      )
    ).toThrow(AuthorizationError);

    const created = container.tournamentService.createTournament(
      {
        id: "trn_cs2_major",
        name: "CS2 Major Universitario",
        organizer: "Liga CS2",
        isPublished: true,
        category: "ESPORTS",
        disciplineId: "CS2",
        format: "SINGLE_ELIMINATION",
        seriesFormat: "BO3",
        maxParticipants: 4,
        scoringStrategyKey: "ESPORTS_SERIES_3_0",
        tieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL"],
        disciplineConfig: {
          mapPool: ["Mirage", "Inferno", "Nuke", "Ancient", "Anubis"],
          overtimeRule: "MR12 + Overtime MR3",
        },
        initialParticipants: [
          new Participant({
            id: "cs_navi",
            name: "NAVI",
            tag: "NAVI",
            primaryColor: "#FACC15",
            secondaryColor: "#1E293B",
            crestStyle: "wing",
          }),
          new Participant({
            id: "cs_faze",
            name: "FaZe Clan",
            tag: "FAZE",
            primaryColor: "#EF4444",
            secondaryColor: "#090D16",
            crestStyle: "hexagon",
          }),
        ],
        openRegistrationImmediately: true,
      },
      "Org CS2",
      "ORGANIZER"
    );

    expect(created.disciplineConfig?.mapPool).toContain("Mirage");

    // Gestión de Roster: Referí no puede modificar roster, Organizador sí
    expect(() =>
      container.participantService.addOrUpdateRosterPlayer(
        created.id,
        "cs_navi",
        { name: "s1mple", ign: "s1mple", number: 1, position: "AWPer" },
        "Árbitro",
        "REFEREE"
      )
    ).toThrow(AuthorizationError);

    const withPlayer = container.participantService.addOrUpdateRosterPlayer(
      created.id,
      "cs_navi",
      { id: "navi_p1", name: "Valeriy Vakhovskiy", ign: "b1t", number: 7, position: "Rifler" },
      "Org CS2",
      "ORGANIZER"
    );

    const snapshot = container.tournamentRepo.exportSnapshot();
    const freshRepo = new InMemoryTournamentRepository();
    freshRepo.importSnapshot(snapshot);
    const restored = freshRepo.findById(withPlayer.id)!;

    const navi = restored.getParticipantById("cs_navi")!;
    expect(navi.tag).toBe("NAVI");
    expect(navi.primaryColor).toBe("#FACC15");
    expect(navi.crestStyle).toBe("wing");
    expect(navi.getPlayers()[0]!.ign).toBe("b1t");
    expect(restored.disciplineConfig?.overtimeRule).toBe("MR12 + Overtime MR3");
  });
});

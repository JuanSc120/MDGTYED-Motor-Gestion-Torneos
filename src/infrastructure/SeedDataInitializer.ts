import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { ScoreService } from "@/application/services/ScoreService";
import { TournamentService } from "@/application/services/TournamentService";
import { CrestStyle, Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";

export interface SeedDependencies {
  tournamentRepo: ITournamentRepository;
  tournamentService: TournamentService;
  participantService: ParticipantService;
  scoreService: ScoreService;
  eventService: EventService;
  auditService: AuditLogService;
}

export class SeedDataInitializer {
  public static seedIfEmpty(deps: SeedDependencies): void {
    if (deps.tournamentRepo.findAll().length > 0) {
      return;
    }
    this.seedFootballUniversityCup(deps);
    this.seedVctMastersValorant(deps);
  }

  private static seedFootballUniversityCup(deps: SeedDependencies): void {
    const id = "trn_copa_universitaria_2026";
    const actor = "Juan Carvajal (Organizador)";

    deps.tournamentService.createTournament(
      {
        id,
        name: "Copa Universitaria de Fútbol 2026",
        organizer: "Bienestar Universitario IUC",
        isPublished: true,
        category: "TRADITIONAL_SPORT",
        disciplineId: "FOOTBALL",
        format: "ROUND_ROBIN",
        seriesFormat: "SINGLE_MATCH",
        maxParticipants: 6,
        minParticipants: 4,
        scoringStrategyKey: "FOOTBALL_3_1_0",
        tieBreakOrder: ["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR", "FAIR_PLAY"],
        statisticsStrategyKey: "FOOTBALL_STATS",
        disciplineConfig: { periodDurationMinutes: 45, periodsCount: 2 },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const teams: Array<{
      id: string;
      name: string;
      shortName: string;
      primaryColor: string;
      secondaryColor: string;
      crestStyle: CrestStyle;
      players: string[];
    }> = [
      { id: "fut_ing", name: "Ingeniería FC", shortName: "ING", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", players: ["Carlos Ruiz", "Mateo Díaz", "Juan Torres"] },
      { id: "fut_arq", name: "Arquitectura SC", shortName: "ARQ", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "crest", players: ["Luis Mora", "Sofía Gómez", "Daniel Cruz"] },
      { id: "fut_der", name: "Derecho United", shortName: "DER", primaryColor: "#F59E0B", secondaryColor: "#451A03", crestStyle: "shield", players: ["Andrés Pérez", "Julián Vega", "Tomás Gil"] },
      { id: "fut_adm", name: "Administración Athletic", shortName: "ADM", primaryColor: "#EF4444", secondaryColor: "#450A0A", crestStyle: "crest", players: ["Camila Rojas", "David León", "Nicolás Paz"] },
    ];

    teams.forEach((team, idx) => {
      const players = team.players.map(
        (plName, pIdx) =>
          new Player({
            id: `${team.id}_p${pIdx + 1}`,
            name: plName,
            participantId: team.id,
            number: (idx + 1) * 10 + pIdx + 1,
            position: pIdx === 0 ? "DEL" : pIdx === 1 ? "MED" : "DEF",
          })
      );
      deps.participantService.registerParticipant(
        id,
        new Participant({
          id: team.id,
          name: team.name,
          shortName: team.shortName,
          tag: team.shortName,
          primaryColor: team.primaryColor,
          secondaryColor: team.secondaryColor,
          crestStyle: team.crestStyle,
          players,
        }),
        actor,
        "ORGANIZER"
      );
    });

    deps.participantService.closeRegistration(id, actor, "ORGANIZER");
    deps.participantService.generateFixture(id, actor, "ORGANIZER");
    deps.participantService.startTournament(id, actor, "ORGANIZER");

    const matches = deps.tournamentRepo.findById(id)!.getMatches();
    const m0 = matches[0];
    const m1 = matches[1];
    const m2 = matches[2];

    if (m0 && m0.homeParticipantId && m0.awayParticipantId) {
      deps.scoreService.startMatch(id, m0.id, "Árbitro Central", "REFEREE");
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m0.id,
          participantId: m0.homeParticipantId,
          playerId: `${m0.homeParticipantId}_p1`,
          type: "GOAL",
          minuteOrPeriod: 19,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m0.id,
          participantId: m0.homeParticipantId,
          playerId: `${m0.homeParticipantId}_p2`,
          type: "ASSIST",
          minuteOrPeriod: 19,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m0.id,
          participantId: m0.homeParticipantId,
          playerId: `${m0.homeParticipantId}_p1`,
          type: "GOAL",
          minuteOrPeriod: 64,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m0.id,
          participantId: m0.awayParticipantId,
          playerId: `${m0.awayParticipantId}_p1`,
          type: "GOAL",
          minuteOrPeriod: 78,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m0.id,
          participantId: m0.awayParticipantId,
          playerId: `${m0.awayParticipantId}_p3`,
          type: "YELLOW_CARD",
          minuteOrPeriod: 82,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.scoreService.finishMatch(id, m0.id, "Árbitro Central", "REFEREE", {
        home: 2,
        away: 1,
        periods: [
          { number: 1, label: "1T", home: 1, away: 0 },
          { number: 2, label: "2T", home: 1, away: 1 },
        ],
      });
    }

    if (m1 && m1.homeParticipantId && m1.awayParticipantId) {
      deps.scoreService.startMatch(id, m1.id, "Árbitro Central", "REFEREE");
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m1.id,
          participantId: m1.homeParticipantId,
          playerId: `${m1.homeParticipantId}_p1`,
          type: "GOAL",
          minuteOrPeriod: 31,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m1.id,
          participantId: m1.awayParticipantId,
          playerId: `${m1.awayParticipantId}_p2`,
          type: "GOAL",
          minuteOrPeriod: 55,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.scoreService.finishMatch(id, m1.id, "Árbitro Central", "REFEREE", {
        home: 1,
        away: 1,
        periods: [
          { number: 1, label: "1T", home: 1, away: 0 },
          { number: 2, label: "2T", home: 0, away: 1 },
        ],
      });
    }

    if (m2 && m2.homeParticipantId && m2.awayParticipantId) {
      deps.scoreService.startMatch(id, m2.id, "Árbitro Central", "REFEREE");
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m2.id,
          participantId: m2.homeParticipantId,
          playerId: `${m2.homeParticipantId}_p1`,
          type: "GOAL",
          minuteOrPeriod: 12,
        },
        "Árbitro Central",
        "REFEREE"
      );
      deps.scoreService.updateProvisionalScore(
        id,
        m2.id,
        { home: 1, away: 0 },
        "Árbitro Central",
        "REFEREE"
      );
    }
  }

  private static seedVctMastersValorant(deps: SeedDependencies): void {
    const id = "trn_vct_masters_kickoff";
    const actor = "Comité Esports MDGTYED";

    deps.tournamentService.createTournament(
      {
        id,
        name: "VCT Masters Kickoff — Valorant",
        organizer: "Liga Universitaria Esports",
        isPublished: true,
        category: "ESPORTS",
        disciplineId: "VALORANT",
        format: "DOUBLE_ELIMINATION",
        seriesFormat: "BO3",
        maxParticipants: 8,
        minParticipants: 4,
        scoringStrategyKey: "ESPORTS_SERIES_3_0",
        tieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"],
        statisticsStrategyKey: "ESPORTS_STATS",
        disciplineConfig: {
          mapPool: ["Abyss", "Bind", "Haven", "Lotus", "Sunset"],
          overtimeRule: "MR12 + Overtime Win-by-2",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const rosters: Array<{
      id: string;
      name: string;
      shortName: string;
      primaryColor: string;
      secondaryColor: string;
      crestStyle: CrestStyle;
      players: string[];
    }> = [
      { id: "val_lev", name: "Leviatán", shortName: "LEV", primaryColor: "#0EA5E9", secondaryColor: "#0F172A", crestStyle: "wing", players: ["aspas", "kiNgg", "Mazino", "tex", "C0M"] },
      { id: "val_kru", name: "KRÜ Esports", shortName: "KRU", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "hexagon", players: ["keznit", "Melser", "Shyy", "heat", "mta"] },
      { id: "val_sen", name: "Sentinels", shortName: "SEN", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "shield", players: ["TenZ", "zekken", "johnqt", "Sacy", "Zellsis"] },
      { id: "val_loud", name: "LOUD", shortName: "LOUD", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "hexagon", players: ["Less", "Saadhak", "cauanzin", "tuyz", "pANcada"] },
      { id: "val_fnc", name: "Fnatic", shortName: "FNC", primaryColor: "#F97316", secondaryColor: "#18181B", crestStyle: "crest", players: ["Derke", "Boaster", "Alfajer", "Chronicle", "Leo"] },
      { id: "val_prx", name: "Paper Rex", shortName: "PRX", primaryColor: "#F43F5E", secondaryColor: "#312E81", crestStyle: "wing", players: ["f0rsakeN", "something", "Jinggg", "d4v41", "mindfreak"] },
      { id: "val_drx", name: "DRX", shortName: "DRX", primaryColor: "#3B82F6", secondaryColor: "#0F172A", crestStyle: "shield", players: ["MaKo", "BuZz", "Foxy9", "BeYN", "Flashback"] },
      { id: "val_th", name: "Team Heretics", shortName: "TH", primaryColor: "#A855F7", secondaryColor: "#171717", crestStyle: "crest", players: ["MiniBoo", "Boo", "benjyfishy", "RieNs", "Wo0t"] },
    ];

    rosters.forEach((team, idx) => {
      const players = team.players.map(
        (ign, pIdx) =>
          new Player({
            id: `${team.id}_p${pIdx + 1}`,
            name: ign,
            ign,
            participantId: team.id,
            number: pIdx + 1,
            position: pIdx === 0 ? "Duelist" : pIdx === 1 ? "IGL" : "Flex",
          })
      );
      deps.participantService.registerParticipant(
        id,
        new Participant({
          id: team.id,
          name: team.name,
          shortName: team.shortName,
          tag: team.shortName,
          primaryColor: team.primaryColor,
          secondaryColor: team.secondaryColor,
          crestStyle: team.crestStyle,
          seed: idx + 1,
          players,
        }),
        actor,
        "ORGANIZER"
      );
    });

    deps.participantService.closeRegistration(id, actor, "ORGANIZER");
    deps.participantService.generateFixture(id, actor, "ORGANIZER");
    deps.participantService.startTournament(id, actor, "ORGANIZER");

    const ubR1 = deps.tournamentRepo
      .findById(id)!
      .getMatches()
      .filter((m) => m.bracketSide === "UPPER" && m.round === 1);

    const sampleSeries = [
      {
        home: 2,
        away: 1,
        periods: [
          { number: 1, label: "Ascent", home: 13, away: 9 },
          { number: 2, label: "Bind", home: 10, away: 13 },
          { number: 3, label: "Haven", home: 13, away: 7 },
        ],
        homeStats: { kills: 62, deaths: 41, assists: 18 },
        awayStats: { kills: 45, deaths: 54, assists: 12 },
      },
      {
        home: 2,
        away: 0,
        periods: [
          { number: 1, label: "Lotus", home: 13, away: 8 },
          { number: 2, label: "Sunset", home: 13, away: 10 },
        ],
        homeStats: { kills: 48, deaths: 30, assists: 15 },
        awayStats: { kills: 32, deaths: 44, assists: 9 },
      },
      {
        home: 1,
        away: 2,
        periods: [
          { number: 1, label: "Split", home: 13, away: 11 },
          { number: 2, label: "Icebox", home: 7, away: 13 },
          { number: 3, label: "Breeze", home: 9, away: 13 },
        ],
        homeStats: { kills: 47, deaths: 51, assists: 14 },
        awayStats: { kills: 58, deaths: 43, assists: 20 },
      },
    ];

    ubR1.slice(0, 3).forEach((m, idx) => {
      const cfg = sampleSeries[idx]!;
      if (!m.homeParticipantId || !m.awayParticipantId) return;

      deps.scoreService.startMatch(id, m.id, "Admin VCT", "REFEREE");

      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m.id,
          participantId: m.homeParticipantId,
          playerId: `${m.homeParticipantId}_p1`,
          type: "KILL",
          minuteOrPeriod: 1,
          value: cfg.homeStats.kills,
        },
        "Admin VCT",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m.id,
          participantId: m.homeParticipantId,
          playerId: `${m.homeParticipantId}_p1`,
          type: "DEATH",
          minuteOrPeriod: 1,
          value: cfg.homeStats.deaths,
        },
        "Admin VCT",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m.id,
          participantId: m.homeParticipantId,
          playerId: `${m.homeParticipantId}_p1`,
          type: "ASSIST",
          minuteOrPeriod: 1,
          value: cfg.homeStats.assists,
        },
        "Admin VCT",
        "REFEREE"
      );

      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m.id,
          participantId: m.awayParticipantId,
          playerId: `${m.awayParticipantId}_p1`,
          type: "KILL",
          minuteOrPeriod: 1,
          value: cfg.awayStats.kills,
        },
        "Admin VCT",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m.id,
          participantId: m.awayParticipantId,
          playerId: `${m.awayParticipantId}_p1`,
          type: "DEATH",
          minuteOrPeriod: 1,
          value: cfg.awayStats.deaths,
        },
        "Admin VCT",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        {
          tournamentId: id,
          matchId: m.id,
          participantId: m.awayParticipantId,
          playerId: `${m.awayParticipantId}_p1`,
          type: "ASSIST",
          minuteOrPeriod: 1,
          value: cfg.awayStats.assists,
        },
        "Admin VCT",
        "REFEREE"
      );

      deps.scoreService.finishMatch(id, m.id, "Admin VCT", "REFEREE", {
        home: cfg.home,
        away: cfg.away,
        periods: cfg.periods,
      });
    });

    // Dejar el cuarto cruce de Upper Quarterfinals En Vivo (1-1 en mapas)
    const liveMatch = ubR1[3];
    if (liveMatch && liveMatch.homeParticipantId && liveMatch.awayParticipantId) {
      deps.scoreService.startMatch(id, liveMatch.id, "Admin VCT", "REFEREE");
      deps.scoreService.updateProvisionalScore(
        id,
        liveMatch.id,
        {
          home: 1,
          away: 1,
          periods: [
            { number: 1, label: "Ascent", home: 13, away: 11 },
            { number: 2, label: "Lotus", home: 9, away: 13 },
          ],
        },
        "Admin VCT",
        "REFEREE"
      );
    }
  }
}

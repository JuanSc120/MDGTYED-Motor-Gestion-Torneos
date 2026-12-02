import { IAuthRepository, User, hashPasswordSync } from "@/domain/auth";
import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { ScoreService } from "@/application/services/ScoreService";
import { TournamentService } from "@/application/services/TournamentService";
import { CrestIcon, CrestStyle, Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";

export interface SeedDependencies {
  tournamentRepo: ITournamentRepository;
  tournamentService: TournamentService;
  participantService: ParticipantService;
  scoreService: ScoreService;
  eventService: EventService;
  auditService: AuditLogService;
  authRepo?: IAuthRepository;
}

interface ClubSeed {
  id: string;
  name: string;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
  crestIcon: CrestIcon;
  players: string[];
}

function registerClub(
  deps: SeedDependencies,
  tournamentId: string,
  club: ClubSeed,
  seed: number,
  isEsports: boolean,
  actor: string
): void {
  const players = club.players.map(
    (plName, pIdx) =>
      new Player({
        id: `${club.id}_p${pIdx + 1}`,
        name: plName,
        ign: isEsports ? plName : undefined,
        participantId: club.id,
        number: (seed + 1) * 10 + pIdx + 1,
        position: isEsports
          ? pIdx === 0
            ? "Duelist / Carry"
            : pIdx === 1
              ? "IGL"
              : "Flex"
          : pIdx === 0
            ? "DEL"
            : pIdx === 1
              ? "MED"
              : "DEF",
      })
  );

  deps.participantService.registerParticipant(
    tournamentId,
    new Participant({
      id: club.id,
      name: club.name,
      shortName: club.tag,
      tag: club.tag,
      primaryColor: club.primaryColor,
      secondaryColor: club.secondaryColor,
      crestStyle: club.crestStyle,
      crestIcon: club.crestIcon,
      seed,
      players,
    }),
    actor,
    "ORGANIZER"
  );
}

export class SeedDataInitializer {
  public static seedIfEmpty(deps: SeedDependencies): void {
    if (deps.authRepo) {
      this.seedUsersIfEmpty(deps.authRepo);
    }
    if (deps.tournamentRepo.findAll().length > 0) {
      return;
    }
    this.seedCopaUniversitariaBogota(deps);
    this.seedVctMastersValorant(deps);
    this.seedLigaNocturnaEaFc(deps);
    this.seedTorneoRelampagoSabana(deps);
    this.seedChallengerSeriesValorant(deps);
    this.seedCopaInterfacultades(deps);
  }

  public static seedUsersIfEmpty(authRepo: IAuthRepository): void {
    if (authRepo.findAllUsers().length > 0) {
      return;
    }

    const now = "2026-12-01T10:00:00.000Z";
    const seedUsers: User[] = [
      {
        id: "usr_admin_01",
        name: "Alex Torres",
        email: "admin@mdgtyed.com",
        passwordHash: hashPasswordSync("Admin2026!"),
        role: "ORGANIZER",
        twoFactorEnabled: true,
        twoFactorSecret: "JBSWY3DPEHPK3PXP",
        backupCodes: [
          "ADM1-8A4K",
          "ADM2-9P2M",
          "ADM3-4X7Q",
          "ADM4-6T9W",
          "ADM5-3N8R",
          "ADM6-5V1Z",
        ],
        status: "ACTIVE",
        createdAt: now,
        lastLoginAt: null,
      },
      {
        id: "usr_referee_01",
        name: "Elena Morales",
        email: "arbitro@mdgtyed.com",
        passwordHash: hashPasswordSync("Arbitro2026!"),
        role: "REFEREE",
        twoFactorEnabled: true,
        twoFactorSecret: "KRSXG5CTMVRXEZLU",
        backupCodes: [
          "REF1-7B2N",
          "REF2-5K8P",
          "REF3-9M4V",
          "REF4-2D6H",
          "REF5-8W3Q",
          "REF6-4L9X",
        ],
        status: "ACTIVE",
        createdAt: now,
        lastLoginAt: null,
      },
      {
        id: "usr_spectator_01",
        name: "Carlos Vega",
        email: "espectador@mdgtyed.com",
        passwordHash: hashPasswordSync("Espectador2026!"),
        role: "SPECTATOR",
        twoFactorEnabled: false,
        twoFactorSecret: "MZXW6YTBOI5W24TN",
        backupCodes: [
          "ESP1-6H3Y",
          "ESP2-2C9R",
          "ESP3-8F5T",
          "ESP4-4J7N",
          "ESP5-9P2K",
          "ESP6-3V8M",
        ],
        status: "ACTIVE",
        createdAt: now,
        lastLoginAt: null,
      },
    ];

    for (const user of seedUsers) {
      authRepo.saveUser(user);
    }
  }

  private static seedCopaUniversitariaBogota(deps: SeedDependencies): void {
    const id = "trn_copa_universitaria_2026";
    const actor = "Juan Carvajal (Organizador)";

    deps.tournamentService.createTournament(
      {
        id,
        name: "Copa Universitaria Bogotá 2026",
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
        disciplineConfig: {
          periodDurationMinutes: 45,
          periodsCount: 2,
          dateRange: "02–24 Nov 2026",
          location: "Bogotá, CO",
          prizePool: "Trofeo + $4.000.000 COP",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const clubs: ClubSeed[] = [
      { id: "fut_sab", name: "Atlético Sabana FC", tag: "SAB", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", crestIcon: "lion", players: ["Camilo Pardo", "Mateo Díaz", "Juan Torres"] },
      { id: "fut_rcap", name: "Real Capital", tag: "RCAP", primaryColor: "#F59E0B", secondaryColor: "#1E293B", crestStyle: "crest", crestIcon: "crown", players: ["Andrés Pérez", "Julián Vega", "Tomás Gil"] },
      { id: "fut_mon", name: "Deportivo Monserrate", tag: "MON", primaryColor: "#06B6D4", secondaryColor: "#0F172A", crestStyle: "shield", crestIcon: "eagle", players: ["Luis Mora", "Sofía Gómez", "Daniel Cruz"] },
      { id: "fut_bog", name: "Bogotá United", tag: "BOG", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "crest", crestIcon: "classic", players: ["Camila Rojas", "David León", "Nicolás Paz"] },
      { id: "fut_and", name: "Andes Sporting", tag: "AND", primaryColor: "#3B82F6", secondaryColor: "#0B1120", crestStyle: "shield", crestIcon: "phoenix", players: ["Sebastián Cano", "Gabriel Ortiz", "Felipe Reyes"] },
      { id: "fut_est", name: "Estrella del Norte", tag: "EST", primaryColor: "#A855F7", secondaryColor: "#1E1B4B", crestStyle: "crest", crestIcon: "star", players: ["Paula Méndez", "Esteban Lara", "Simón Vargas"] },
    ];

    clubs.forEach((c, idx) => registerClub(deps, id, c, idx + 1, false, actor));
    deps.participantService.closeRegistration(id, actor, "ORGANIZER");
    deps.participantService.generateFixture(id, actor, "ORGANIZER");
    deps.participantService.startTournament(id, actor, "ORGANIZER");

    const matches = deps.tournamentRepo.findById(id)!.getMatches();
    const m0 = matches[0];
    const m1 = matches[1];
    const m2 = matches[2];

    if (m0?.homeParticipantId && m0.awayParticipantId) {
      deps.scoreService.startMatch(id, m0.id, "Árbitro Central", "REFEREE");
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m0.id, participantId: m0.homeParticipantId, playerId: `${m0.homeParticipantId}_p1`, type: "GOAL", minuteOrPeriod: 19 },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m0.id, participantId: m0.homeParticipantId, playerId: `${m0.homeParticipantId}_p2`, type: "ASSIST", minuteOrPeriod: 19 },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m0.id, participantId: m0.homeParticipantId, playerId: `${m0.homeParticipantId}_p1`, type: "GOAL", minuteOrPeriod: 64 },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m0.id, participantId: m0.awayParticipantId, playerId: `${m0.awayParticipantId}_p1`, type: "GOAL", minuteOrPeriod: 78 },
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

    if (m1?.homeParticipantId && m1.awayParticipantId) {
      deps.scoreService.startMatch(id, m1.id, "Árbitro Central", "REFEREE");
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m1.id, participantId: m1.homeParticipantId, playerId: `${m1.homeParticipantId}_p1`, type: "GOAL", minuteOrPeriod: 31 },
        "Árbitro Central",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m1.id, participantId: m1.awayParticipantId, playerId: `${m1.awayParticipantId}_p2`, type: "GOAL", minuteOrPeriod: 55 },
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

    if (m2?.homeParticipantId && m2.awayParticipantId) {
      deps.scoreService.startMatch(id, m2.id, "Árbitro Central", "REFEREE");
      deps.scoreService.updateProvisionalScore(id, m2.id, { home: 1, away: 0 }, "Árbitro Central", "REFEREE");
    }
  }

  private static seedVctMastersValorant(deps: SeedDependencies): void {
    const id = "trn_vct_masters_kickoff";
    const actor = "Comité Esports MDGTYED";

    deps.tournamentService.createTournament(
      {
        id,
        name: "VCT Masters Kickoff LATAM",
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
          dateRange: "14–18 Dic 2026",
          location: "Servidor LATAM Norte",
          prizePool: "$15,000 USD",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const rosters: ClubSeed[] = [
      { id: "val_kry", name: "Kryon Esports", tag: "KRY", primaryColor: "#06B6D4", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "bolt", players: ["KRY_Vex", "KRY_Ray", "KRY_Zed", "KRY_Nox", "KRY_Kai"] },
      { id: "val_vlk", name: "Valkyrie Gaming", tag: "VLK", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "wing", crestIcon: "phoenix", players: ["VLK_Freya", "VLK_Sova", "VLK_Astra", "VLK_Nyx", "VLK_Echo"] },
      { id: "val_nova", name: "Nova Strike", tag: "NOVA", primaryColor: "#FF6B2C", secondaryColor: "#18181B", crestStyle: "hexagon", crestIcon: "star", players: ["NOVA_Blaze", "NOVA_Spark", "NOVA_Zen", "NOVA_Volt", "NOVA_Flux"] },
      { id: "val_aeth", name: "Aetheris", tag: "AETH", primaryColor: "#8B5CF6", secondaryColor: "#111827", crestStyle: "wing", crestIcon: "dragon", players: ["AETH_Chrono", "AETH_Mist", "AETH_Orion", "AETH_Rift", "AETH_Sol"] },
      { id: "val_obs", name: "Obsidian Five", tag: "OBS", primaryColor: "#F43F5E", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "skull", players: ["OBS_Blade", "OBS_Kage", "OBS_Jett", "OBS_Omen", "OBS_Raze"] },
      { id: "val_apex", name: "Apex LATAM", tag: "APEX", primaryColor: "#F97316", secondaryColor: "#1C1917", crestStyle: "wing", crestIcon: "wolf", players: ["APEX_Toro", "APEX_Condor", "APEX_Jaguar", "APEX_Puma", "APEX_Lobo"] },
      { id: "val_lev", name: "Leviatán", tag: "LEV", primaryColor: "#0EA5E9", secondaryColor: "#0F172A", crestStyle: "wing", crestIcon: "trident", players: ["aspas", "kiNgg", "Mazino", "tex", "C0M"] },
      { id: "val_kru", name: "KRÜ Esports", tag: "KRU", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "hexagon", crestIcon: "tiger", players: ["keznit", "Melser", "Shyy", "heat", "mta"] },
    ];

    rosters.forEach((c, idx) => registerClub(deps, id, c, idx + 1, true, actor));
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
          { number: 1, label: "Haven", home: 13, away: 9 },
          { number: 2, label: "Bind", home: 10, away: 13 },
          { number: 3, label: "Sunset", home: 13, away: 7 },
        ],
        homeStats: { kills: 62, deaths: 41, assists: 18 },
        awayStats: { kills: 45, deaths: 54, assists: 12 },
      },
      {
        home: 2,
        away: 0,
        periods: [
          { number: 1, label: "Lotus", home: 13, away: 8 },
          { number: 2, label: "Abyss", home: 13, away: 10 },
        ],
        homeStats: { kills: 48, deaths: 30, assists: 15 },
        awayStats: { kills: 32, deaths: 44, assists: 9 },
      },
      {
        home: 1,
        away: 2,
        periods: [
          { number: 1, label: "Split", home: 13, away: 11 },
          { number: 2, label: "Bind", home: 7, away: 13 },
          { number: 3, label: "Haven", home: 9, away: 13 },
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
        { tournamentId: id, matchId: m.id, participantId: m.homeParticipantId, playerId: `${m.homeParticipantId}_p1`, type: "KILL", minuteOrPeriod: 1, value: cfg.homeStats.kills },
        "Admin VCT",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m.id, participantId: m.homeParticipantId, playerId: `${m.homeParticipantId}_p1`, type: "DEATH", minuteOrPeriod: 1, value: cfg.homeStats.deaths },
        "Admin VCT",
        "REFEREE"
      );
      deps.eventService.registerEvent(
        { tournamentId: id, matchId: m.id, participantId: m.homeParticipantId, playerId: `${m.homeParticipantId}_p1`, type: "ASSIST", minuteOrPeriod: 1, value: cfg.homeStats.assists },
        "Admin VCT",
        "REFEREE"
      );
      deps.scoreService.finishMatch(id, m.id, "Admin VCT", "REFEREE", {
        home: cfg.home,
        away: cfg.away,
        periods: cfg.periods,
      });
    });

    const liveMatch = ubR1[3];
    if (liveMatch?.homeParticipantId && liveMatch.awayParticipantId) {
      deps.scoreService.startMatch(id, liveMatch.id, "Admin VCT", "REFEREE");
      deps.scoreService.updateProvisionalScore(
        id,
        liveMatch.id,
        {
          home: 1,
          away: 1,
          periods: [
            { number: 1, label: "Abyss", home: 13, away: 11 },
            { number: 2, label: "Lotus", home: 9, away: 13 },
          ],
        },
        "Admin VCT",
        "REFEREE"
      );
    }
  }

  private static seedLigaNocturnaEaFc(deps: SeedDependencies): void {
    const id = "trn_liga_nocturna_eafc26";
    const actor = "Liga Digital Colombia";

    deps.tournamentService.createTournament(
      {
        id,
        name: "Liga Nocturna EA FC 26",
        organizer: "ArenaPro Colombia",
        isPublished: true,
        category: "ESPORTS",
        disciplineId: "EA_FC",
        format: "GROUPS_PLAYOFFS",
        seriesFormat: "SINGLE_MATCH",
        maxParticipants: 8,
        minParticipants: 4,
        groupsCount: 2,
        scoringStrategyKey: "FOOTBALL_3_1_0",
        tieBreakOrder: ["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR"],
        statisticsStrategyKey: "FOOTBALL_STATS",
        disciplineConfig: {
          periodDurationMinutes: 6,
          periodsCount: 2,
          dateRange: "01–15 Dic 2026",
          location: "Servidor Bogotá / Miami",
          prizePool: "$3.000.000 COP",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const clubs: ClubSeed[] = [
      { id: "fc_bog", name: "Bogotá United", tag: "BOG", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "crest", crestIcon: "classic", players: ["BOG_Santi", "BOG_Nico"] },
      { id: "fc_rcap", name: "Real Capital", tag: "RCAP", primaryColor: "#F59E0B", secondaryColor: "#1E293B", crestStyle: "crest", crestIcon: "crown", players: ["RCAP_Alejo", "RCAP_Dani"] },
      { id: "fc_sen", name: "Sentinels", tag: "SEN", primaryColor: "#EF4444", secondaryColor: "#090D16", crestStyle: "shield", crestIcon: "tiger", players: ["SEN_Pro", "SEN_Kev"] },
      { id: "fc_loud", name: "LOUD", tag: "LOUD", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "hexagon", crestIcon: "bolt", players: ["LOUD_Gui", "LOUD_Mat"] },
      { id: "fc_sab", name: "Atlético Sabana FC", tag: "SAB", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", crestIcon: "lion", players: ["SAB_Juan", "SAB_Leo"] },
      { id: "fc_and", name: "Andes Sporting", tag: "AND", primaryColor: "#3B82F6", secondaryColor: "#0B1120", crestStyle: "shield", crestIcon: "phoenix", players: ["AND_Tobi", "AND_Pab"] },
      { id: "fc_kry", name: "Kryon Esports", tag: "KRY", primaryColor: "#06B6D4", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "bolt", players: ["KRY_Lukas", "KRY_Sam"] },
      { id: "fc_apex", name: "Apex LATAM", tag: "APEX", primaryColor: "#F97316", secondaryColor: "#1C1917", crestStyle: "wing", crestIcon: "wolf", players: ["APEX_Cris", "APEX_Javi"] },
    ];

    clubs.forEach((c, idx) => registerClub(deps, id, c, idx + 1, true, actor));
    deps.participantService.closeRegistration(id, actor, "ORGANIZER");
    deps.participantService.generateFixture(id, actor, "ORGANIZER");
    deps.participantService.startTournament(id, actor, "ORGANIZER");
  }

  private static seedTorneoRelampagoSabana(deps: SeedDependencies): void {
    const id = "trn_relampago_sabana";
    const actor = "Coordinación Sabana";

    deps.tournamentService.createTournament(
      {
        id,
        name: "Torneo Relámpago Sabana",
        organizer: "Red Deportiva Sabana",
        isPublished: true,
        category: "TRADITIONAL_SPORT",
        disciplineId: "BASKETBALL",
        format: "SINGLE_ELIMINATION",
        seriesFormat: "SINGLE_MATCH",
        maxParticipants: 4,
        minParticipants: 2,
        scoringStrategyKey: "BASKETBALL_2_1",
        tieBreakOrder: ["HEAD_TO_HEAD", "GOAL_DIFFERENCE", "GOALS_FOR"],
        statisticsStrategyKey: "BASKETBALL_STATS",
        disciplineConfig: {
          periodDurationMinutes: 10,
          periodsCount: 4,
          dateRange: "20–21 Dic 2026",
          location: "Chía / Sabana, CO",
          prizePool: "Trofeo + Kit HyperCore",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const clubs: ClubSeed[] = [
      { id: "bas_sab", name: "Atlético Sabana FC", tag: "SAB", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", crestIcon: "lion", players: ["Martín Ríos", "Damián Soto"] },
      { id: "bas_and", name: "Andes Sporting", tag: "AND", primaryColor: "#3B82F6", secondaryColor: "#0B1120", crestStyle: "shield", crestIcon: "phoenix", players: ["Sergio Gil", "Óscar Díaz"] },
      { id: "bas_est", name: "Estrella del Norte", tag: "EST", primaryColor: "#A855F7", secondaryColor: "#1E1B4B", crestStyle: "crest", crestIcon: "star", players: ["Hugo Cruz", "Bruno Paz"] },
      { id: "bas_mon", name: "Deportivo Monserrate", tag: "MON", primaryColor: "#06B6D4", secondaryColor: "#0F172A", crestStyle: "shield", crestIcon: "eagle", players: ["Iván Mora", "Raúl León"] },
    ];

    clubs.forEach((c, idx) => registerClub(deps, id, c, idx + 1, false, actor));
  }

  private static seedChallengerSeriesValorant(deps: SeedDependencies): void {
    const id = "trn_challenger_valorant";
    const actor = "Circuitos LATAM";

    deps.tournamentService.createTournament(
      {
        id,
        name: "Challenger Series Valorant",
        organizer: "HyperCore Circuit",
        isPublished: true,
        category: "ESPORTS",
        disciplineId: "VALORANT",
        format: "SWISS_STAGE",
        seriesFormat: "BO1",
        maxParticipants: 8,
        minParticipants: 4,
        scoringStrategyKey: "ESPORTS_SERIES_3_0",
        tieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"],
        statisticsStrategyKey: "ESPORTS_STATS",
        disciplineConfig: {
          mapPool: ["Abyss", "Bind", "Haven", "Lotus", "Sunset"],
          overtimeRule: "MR12 + Overtime Win-by-2",
          dateRange: "04–12 Dic 2026",
          location: "Servidor Bogotá",
          prizePool: "$5,000 USD",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const orgs: ClubSeed[] = [
      { id: "ch_nova", name: "Nova Strike", tag: "NOVA", primaryColor: "#FF6B2C", secondaryColor: "#18181B", crestStyle: "hexagon", crestIcon: "star", players: ["Blaze", "Spark", "Zen"] },
      { id: "ch_aeth", name: "Aetheris", tag: "AETH", primaryColor: "#8B5CF6", secondaryColor: "#111827", crestStyle: "wing", crestIcon: "dragon", players: ["Chrono", "Mist", "Orion"] },
      { id: "ch_obs", name: "Obsidian Five", tag: "OBS", primaryColor: "#F43F5E", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "skull", players: ["Blade", "Kage", "Jett"] },
      { id: "ch_vlk", name: "Valkyrie Gaming", tag: "VLK", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "wing", crestIcon: "phoenix", players: ["Freya", "Sova", "Astra"] },
      { id: "ch_kry", name: "Kryon Esports", tag: "KRY", primaryColor: "#06B6D4", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "bolt", players: ["Vex", "Ray", "Zed"] },
      { id: "ch_apex", name: "Apex LATAM", tag: "APEX", primaryColor: "#F97316", secondaryColor: "#1C1917", crestStyle: "wing", crestIcon: "wolf", players: ["Toro", "Condor", "Jaguar"] },
    ];

    orgs.forEach((c, idx) => registerClub(deps, id, c, idx + 1, true, actor));
    deps.participantService.closeRegistration(id, actor, "ORGANIZER");
    deps.participantService.generateFixture(id, actor, "ORGANIZER");
    deps.participantService.startTournament(id, actor, "ORGANIZER");
  }

  private static seedCopaInterfacultades(deps: SeedDependencies): void {
    const id = "trn_copa_interfacultades";
    const actor = "Decanatura Deportes";

    deps.tournamentService.createTournament(
      {
        id,
        name: "Copa Interfacultades",
        organizer: "Institución Universitaria de Colombia",
        isPublished: true,
        category: "TRADITIONAL_SPORT",
        disciplineId: "VOLLEYBALL_SETS",
        format: "ROUND_ROBIN",
        seriesFormat: "BO5",
        maxParticipants: 6,
        minParticipants: 4,
        scoringStrategyKey: "SETS_3_2_1_0",
        tieBreakOrder: ["MAP_DIFFERENTIAL", "HEAD_TO_HEAD", "GOAL_DIFFERENCE"],
        statisticsStrategyKey: "SETS_STATS",
        disciplineConfig: {
          pointsPerSet: 25,
          dateRange: "08–19 Dic 2026",
          location: "Coliseo IUC, Bogotá",
          prizePool: "Copa Institucional 2026",
        },
        openRegistrationImmediately: true,
      },
      actor,
      "ORGANIZER"
    );

    const teams: ClubSeed[] = [
      { id: "vol_ing", name: "Ingeniería FC", tag: "ING", primaryColor: "#10B981", secondaryColor: "#052E16", crestStyle: "shield", crestIcon: "trident", players: ["Valeria Franco", "Carlos Ruiz"] },
      { id: "vol_arq", name: "Arquitectura SC", tag: "ARQ", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "crest", crestIcon: "crown", players: ["Laura Navarro", "Luis Mora"] },
      { id: "vol_sab", name: "Atlético Sabana FC", tag: "SAB", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", crestIcon: "lion", players: ["Sara Morales", "Mateo Díaz"] },
      { id: "vol_rcap", name: "Real Capital", tag: "RCAP", primaryColor: "#F59E0B", secondaryColor: "#1E293B", crestStyle: "crest", crestIcon: "crown", players: ["Diana Correa", "Andrés Pérez"] },
    ];

    teams.forEach((c, idx) => registerClub(deps, id, c, idx + 1, false, actor));
  }
}

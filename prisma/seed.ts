import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { AuditLogService } from "../src/application/services/AuditLogService";
import { EventService } from "../src/application/services/EventService";
import { ParticipantService } from "../src/application/services/ParticipantService";
import { ScoreService } from "../src/application/services/ScoreService";
import { TournamentService } from "../src/application/services/TournamentService";
import { CrestIcon, CrestStyle, Participant } from "../src/domain/entities/Participant";
import { Player } from "../src/domain/entities/Player";
import { hashPassword } from "../src/infrastructure/auth/otp";
import { InMemoryAuditRepository } from "../src/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryTournamentRepository } from "../src/infrastructure/repositories/InMemoryTournamentRepository";
import { PrismaTournamentRepository } from "../src/infrastructure/repositories/PrismaTournamentRepository";

const prisma = new PrismaClient();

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
  participantService: ParticipantService,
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
            ? "Duelist"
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

  participantService.registerParticipant(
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

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminName = process.env.ADMIN_NAME?.trim() || "Administrador MDGTYED";
  const adminInitialPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();

  if (!adminEmail || !adminInitialPassword) {
    throw new Error(
      "Debes definir ADMIN_EMAIL y ADMIN_INITIAL_PASSWORD en .env antes de ejecutar el seed."
    );
  }

  // 1. Limpiar cuentas demo antiguas (@mdgtyed.edu.co / @mdgtyed.com) y sus torneos demo heredados
  await prisma.user.deleteMany({
    where: {
      OR: [
        { email: { endsWith: "@mdgtyed.edu.co" } },
        { email: { endsWith: "@mdgtyed.com" } },
      ],
    },
  });

  // 2. Upsert del único ADMIN global definido en .env
  const passwordHash = await hashPassword(adminInitialPassword);
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: "ADMIN",
      twoFactorEnabled: true,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      twoFactorEnabled: true,
    },
  });

  // 3. Crear 2 torneos públicos de comunidad abierta si aún no hay torneos cargados
  const existingCount = await prisma.tournamentRecord.count();
  if (existingCount === 0) {
    const memRepo = new InMemoryTournamentRepository();
    const memAuditRepo = new InMemoryAuditRepository();
    const auditService = new AuditLogService(memAuditRepo);
    const participantService = new ParticipantService(memRepo, auditService);
    const tournamentService = new TournamentService(memRepo, participantService, auditService);
    const scoreService = new ScoreService(memRepo, auditService);
    const eventService = new EventService(memRepo, auditService);

    // Torneo 1: Liga Abierta de Fútbol 2026
    const futId = "trn_liga_abierta_futbol_2026";
    const futActor = "Comunidad MDGTYED";
    tournamentService.createTournament(
      {
        id: futId,
        name: "Liga Abierta de Fútbol 2026",
        organizer: futActor,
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
          dateRange: "Temporada 2026",
          location: "Bogotá, CO",
          prizePool: "Trofeo + $4.000.000 COP",
        },
        openRegistrationImmediately: true,
      },
      futActor,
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
    clubs.forEach((c, idx) => registerClub(participantService, futId, c, idx + 1, false, futActor));
    participantService.closeRegistration(futId, futActor, "ORGANIZER");
    participantService.generateFixture(futId, futActor, "ORGANIZER");
    participantService.startTournament(futId, futActor, "ORGANIZER");

    const futMatches = memRepo.findById(futId)!.getMatches();
    if (futMatches[0]?.homeParticipantId && futMatches[0].awayParticipantId) {
      scoreService.startMatch(futId, futMatches[0].id, adminUser.name, "REFEREE");
      eventService.registerEvent(
        { tournamentId: futId, matchId: futMatches[0].id, participantId: futMatches[0].homeParticipantId, playerId: `${futMatches[0].homeParticipantId}_p1`, type: "GOAL", minuteOrPeriod: 19 },
        adminUser.name,
        "REFEREE"
      );
      scoreService.finishMatch(futId, futMatches[0].id, adminUser.name, "REFEREE", { home: 2, away: 1 });
    }
    if (futMatches[1]?.homeParticipantId && futMatches[1].awayParticipantId) {
      scoreService.startMatch(futId, futMatches[1].id, adminUser.name, "REFEREE");
      scoreService.finishMatch(futId, futMatches[1].id, adminUser.name, "REFEREE", { home: 1, away: 1 });
    }

    // Torneo 2: VCT Community Kickoff — Valorant
    const valId = "trn_vct_community_kickoff";
    const valActor = "MDGTYED Esports";
    tournamentService.createTournament(
      {
        id: valId,
        name: "VCT Community Kickoff — Valorant",
        organizer: valActor,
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
          dateRange: "Temporada 2026",
          location: "Servidor LATAM Norte",
          prizePool: "$15,000 USD",
        },
        openRegistrationImmediately: true,
      },
      valActor,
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
    rosters.forEach((c, idx) => registerClub(participantService, valId, c, idx + 1, true, valActor));
    participantService.closeRegistration(valId, valActor, "ORGANIZER");
    participantService.generateFixture(valId, valActor, "ORGANIZER");
    participantService.startTournament(valId, valActor, "ORGANIZER");

    const ubR1 = memRepo
      .findById(valId)!
      .getMatches()
      .filter((m) => m.bracketSide === "UPPER" && m.round === 1);

    if (ubR1[0]?.homeParticipantId && ubR1[0].awayParticipantId) {
      scoreService.startMatch(valId, ubR1[0].id, adminUser.name, "REFEREE");
      eventService.registerEvent(
        { tournamentId: valId, matchId: ubR1[0].id, participantId: ubR1[0].homeParticipantId, playerId: `${ubR1[0].homeParticipantId}_p1`, type: "KILL", minuteOrPeriod: 1, value: 24 },
        adminUser.name,
        "REFEREE"
      );
      eventService.registerEvent(
        { tournamentId: valId, matchId: ubR1[0].id, participantId: ubR1[0].homeParticipantId, playerId: `${ubR1[0].homeParticipantId}_p1`, type: "DEATH", minuteOrPeriod: 1, value: 14 },
        adminUser.name,
        "REFEREE"
      );
      eventService.registerEvent(
        { tournamentId: valId, matchId: ubR1[0].id, participantId: ubR1[0].homeParticipantId, playerId: `${ubR1[0].homeParticipantId}_p1`, type: "ASSIST", minuteOrPeriod: 1, value: 8 },
        adminUser.name,
        "REFEREE"
      );
      scoreService.finishMatch(valId, ubR1[0].id, adminUser.name, "REFEREE", {
        home: 2,
        away: 1,
        periods: [
          { number: 1, label: "Haven", home: 13, away: 9 },
          { number: 2, label: "Bind", home: 10, away: 13 },
          { number: 3, label: "Lotus", home: 13, away: 7 },
        ],
      });
    }

    const prismaRepo = new PrismaTournamentRepository(prisma);
    for (const tid of [futId, valId]) {
      const domainT = memRepo.findById(tid);
      if (!domainT) continue;
      await prismaRepo.createWithAudit({
        tournament: domainT,
        ownerId: adminUser.id,
        actorName: adminUser.name,
        actorRole: "ADMIN",
        reason: `Seed inicial comunidad abierta: ${domainT.name}`,
      });
    }
  }

  const finalUsers = await prisma.user.count();
  const finalTournaments = await prisma.tournamentRecord.count();
  console.info(
    `[MDGTYED Seed] Admin único: ${adminUser.email} | Usuarios totales: ${finalUsers} | Torneos totales: ${finalTournaments}`
  );
}

main()
  .catch((err) => {
    console.error("[MDGTYED Seed] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

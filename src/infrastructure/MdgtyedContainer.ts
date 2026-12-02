import { AuditLogService } from "@/application/services/AuditLogService";
import { EventService } from "@/application/services/EventService";
import { MatchExecutionService } from "@/application/services/MatchExecutionService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { RulesService } from "@/application/services/RulesService";
import { ScoreService } from "@/application/services/ScoreService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { TournamentService } from "@/application/services/TournamentService";
import {
  IAuditRepository,
  InMemoryAuditRepository,
} from "@/infrastructure/repositories/InMemoryAuditRepository";
import {
  ITournamentRepository,
  InMemoryTournamentRepository,
} from "@/infrastructure/repositories/InMemoryTournamentRepository";
import {
  LocalStorageAuditRepository,
  LocalStorageTournamentRepository,
} from "@/infrastructure/repositories/LocalStorageRepositories";
import { SeedDataInitializer } from "./SeedDataInitializer";

export interface MdgtyedContainer {
  tournamentRepo: ITournamentRepository;
  auditRepo: IAuditRepository;
  auditService: AuditLogService;
  standingsEngine: StandingsEngine;
  tournamentService: TournamentService;
  participantService: ParticipantService;
  matchExecutionService: MatchExecutionService;
  scoreService: ScoreService;
  eventService: EventService;
  rulesService: RulesService;
}

declare global {
  var __mdgtyedContainer: MdgtyedContainer | undefined;
}

export function buildContainer(options?: {
  useLocalStorage?: boolean;
  seed?: boolean;
}): MdgtyedContainer {
  const useLocalStorage = options?.useLocalStorage ?? false;
  const tournamentRepo: ITournamentRepository = useLocalStorage
    ? new LocalStorageTournamentRepository()
    : new InMemoryTournamentRepository();
  const auditRepo: IAuditRepository = useLocalStorage
    ? new LocalStorageAuditRepository()
    : new InMemoryAuditRepository();

  const auditService = new AuditLogService(auditRepo);
  const standingsEngine = new StandingsEngine();
  const participantService = new ParticipantService(tournamentRepo, auditService);
  const tournamentService = new TournamentService(
    tournamentRepo,
    participantService,
    auditService
  );
  const scoreService = new ScoreService(tournamentRepo, auditService);
  const eventService = new EventService(tournamentRepo, auditService);
  const matchExecutionService = new MatchExecutionService(tournamentRepo, auditService);
  const rulesService = new RulesService(tournamentRepo, standingsEngine, auditService);

  const container: MdgtyedContainer = {
    tournamentRepo,
    auditRepo,
    auditService,
    standingsEngine,
    tournamentService,
    participantService,
    matchExecutionService,
    scoreService,
    eventService,
    rulesService,
  };

  if (options?.seed ?? true) {
    SeedDataInitializer.seedIfEmpty({
      tournamentRepo,
      tournamentService,
      participantService,
      scoreService,
      eventService,
      auditService,
    });
  }

  return container;
}

export function getMdgtyedContainer(): MdgtyedContainer {
  if (!globalThis.__mdgtyedContainer) {
    globalThis.__mdgtyedContainer = buildContainer({
      useLocalStorage: false,
      seed: true,
    });
  }
  return globalThis.__mdgtyedContainer;
}

let clientContainer: MdgtyedContainer | undefined;

export function getClientMdgtyedContainer(): MdgtyedContainer {
  if (!clientContainer) {
    clientContainer = buildContainer({
      useLocalStorage: true,
      seed: true,
    });
  }
  return clientContainer;
}

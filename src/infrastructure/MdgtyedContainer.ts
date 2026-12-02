import { AuditLogService } from "@/application/services/AuditLogService";
import { AuthService } from "@/application/services/AuthService";
import { EventService } from "@/application/services/EventService";
import { MatchExecutionService } from "@/application/services/MatchExecutionService";
import { ParticipantService } from "@/application/services/ParticipantService";
import { RulesService } from "@/application/services/RulesService";
import { ScoreService } from "@/application/services/ScoreService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { TournamentService } from "@/application/services/TournamentService";
import type { IAuthRepository } from "@/domain/auth";
import {
  IAuditRepository,
  InMemoryAuditRepository,
} from "@/infrastructure/repositories/InMemoryAuditRepository";
import { InMemoryAuthRepository } from "@/infrastructure/repositories/InMemoryAuthRepository";
import {
  ITournamentRepository,
  InMemoryTournamentRepository,
} from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { LocalStorageAuthRepository } from "@/infrastructure/repositories/LocalStorageAuthRepository";
import {
  LocalStorageAuditRepository,
  LocalStorageTournamentRepository,
} from "@/infrastructure/repositories/LocalStorageRepositories";
import { SeedDataInitializer } from "./SeedDataInitializer";

export interface MdgtyedContainer {
  tournamentRepo: ITournamentRepository;
  auditRepo: IAuditRepository;
  authRepo: IAuthRepository;
  auditService: AuditLogService;
  authService: AuthService;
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
  const authRepo: IAuthRepository = useLocalStorage
    ? new LocalStorageAuthRepository()
    : new InMemoryAuthRepository();

  const auditService = new AuditLogService(auditRepo);
  const authService = new AuthService(authRepo, auditService);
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
    authRepo,
    auditService,
    authService,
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
      authRepo,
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

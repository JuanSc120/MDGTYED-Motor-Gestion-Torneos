import { Match } from "@/domain/entities/Match";
import { MatchEvent } from "@/domain/entities/MatchEvent";
import { MatchScore, UserRole } from "@/domain/entities/types";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";
import { EventService, RegisterEventInput } from "./EventService";
import { ScoreService } from "./ScoreService";

export class MatchExecutionService {
  private readonly scoreService: ScoreService;
  private readonly eventService: EventService;

  constructor(
    tournamentRepo: ITournamentRepository,
    auditService: AuditLogService
  ) {
    this.scoreService = new ScoreService(tournamentRepo, auditService);
    this.eventService = new EventService(tournamentRepo, auditService);
  }

  public startMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Match {
    return this.scoreService.startMatch(tournamentId, matchId, actor, role, expectedVersion);
  }

  public setHalftime(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole
  ): Match {
    return this.scoreService.setHalftime(tournamentId, matchId, actor, role);
  }

  public resumeMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole
  ): Match {
    return this.scoreService.resumeMatch(tournamentId, matchId, actor, role);
  }

  public suspendMatch(
    tournamentId: string,
    matchId: string,
    reason: string,
    actor: string,
    role: UserRole
  ): Match {
    return this.scoreService.suspendMatch(tournamentId, matchId, reason, actor, role);
  }

  public recoverMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole
  ): Match {
    return this.scoreService.recoverMatch(tournamentId, matchId, actor, role);
  }

  public updateScore(
    tournamentId: string,
    matchId: string,
    score: Omit<MatchScore, "isOfficial">,
    actor: string,
    role: UserRole
  ): Match {
    return this.scoreService.updateProvisionalScore(
      tournamentId,
      matchId,
      score,
      actor,
      role
    );
  }

  public finishMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole,
    finalScore?: Omit<MatchScore, "isOfficial">,
    expectedVersion?: number
  ): Match {
    return this.scoreService.finishMatch(
      tournamentId,
      matchId,
      actor,
      role,
      finalScore,
      expectedVersion
    );
  }

  public correctOfficialScore(
    tournamentId: string,
    matchId: string,
    newScore: Omit<MatchScore, "isOfficial">,
    reason: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Match {
    return this.scoreService.correctOfficialScore(
      tournamentId,
      matchId,
      newScore,
      reason,
      actor,
      role,
      expectedVersion
    );
  }

  public registerEvent(
    input: RegisterEventInput,
    actor: string,
    role: UserRole
  ): MatchEvent {
    return this.eventService.registerEvent(input, actor, role);
  }
}

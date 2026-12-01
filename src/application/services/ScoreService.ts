import { Match } from "@/domain/entities/Match";
import { Tournament } from "@/domain/entities/Tournament";
import { MatchScore, UserRole } from "@/domain/entities/types";
import { AuthorizationError, ValidationError } from "@/domain/errors/DomainError";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";

export class ScoreService {
  constructor(
    private readonly tournamentRepo: ITournamentRepository,
    private readonly auditService: AuditLogService
  ) {}

  public startMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId, expectedVersion);
    const prev = match.getStatus();
    match.start(tournament);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "START_MATCH",
      actor,
      role,
      reason: "Inicio de partido",
      previousValue: prev,
      newValue: match.getStatus(),
    });
    return match;
  }

  public setHalftime(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId);
    const prev = match.getStatus();
    match.halftime(tournament);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "HALFTIME_MATCH",
      actor,
      role,
      reason: "Registro de entretiempo",
      previousValue: prev,
      newValue: match.getStatus(),
    });
    return match;
  }

  public resumeMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId);
    const prev = match.getStatus();
    match.resume(tournament);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "RESUME_MATCH",
      actor,
      role,
      reason: "Reanudación de partido",
      previousValue: prev,
      newValue: match.getStatus(),
    });
    return match;
  }

  public suspendMatch(
    tournamentId: string,
    matchId: string,
    reason: string,
    actor: string,
    role: UserRole
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId);
    const prev = match.getStatus();
    match.suspend(reason);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "SUSPEND_MATCH",
      actor,
      role,
      reason,
      previousValue: prev,
      newValue: match.getStatus(),
    });
    return match;
  }

  public recoverMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId);
    const prev = match.getStatus();
    match.recover(tournament);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "RECOVER_MATCH",
      actor,
      role,
      reason: "Recuperación de partido suspendido",
      previousValue: prev,
      newValue: match.getStatus(),
    });
    return match;
  }

  public updateProvisionalScore(
    tournamentId: string,
    matchId: string,
    score: Omit<MatchScore, "isOfficial">,
    actor: string,
    role: UserRole
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId);
    const prevScore = match.getScore();
    match.updateScore(score, tournament);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "UPDATE_PROVISIONAL_SCORE",
      actor,
      role,
      reason: "Actualización de marcador provisional",
      previousValue: prevScore,
      newValue: match.getScore(),
    });
    return match;
  }

  public finishMatch(
    tournamentId: string,
    matchId: string,
    actor: string,
    role: UserRole,
    finalScore?: Omit<MatchScore, "isOfficial">,
    expectedVersion?: number
  ): Match {
    this.assertOperator(role);
    const { tournament, match } = this.loadMatch(tournamentId, matchId, expectedVersion);
    if (finalScore) {
      match.updateScore(finalScore, tournament);
    }
    const prev = match.getStatus();
    match.finish(tournament);
    this.advanceKnockoutIfNeeded(tournament, match);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "MATCH",
      entityId: matchId,
      action: "FINISH_MATCH",
      actor,
      role,
      reason: "Confirmación de resultado oficial y finalización de partido",
      previousValue: prev,
      newValue: { status: match.getStatus(), score: match.getScore() },
    });
    return match;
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
    if (role !== "ORGANIZER") {
      throw new AuthorizationError(
        "Solo un Organizador autorizado puede corregir resultados oficiales."
      );
    }
    if (!reason.trim()) {
      throw new ValidationError("Debe proporcionar una justificación para corregir el resultado.");
    }
    const { tournament, match } = this.loadMatch(tournamentId, matchId, expectedVersion);
    const prevScore = match.getScore();

    if (match.isKnockoutMatch && this.hasDependentKnockoutPlayed(tournament, match)) {
      throw new ValidationError(
        "No se puede corregir el resultado porque la llave eliminatoria siguiente ya fue iniciada."
      );
    }

    tournament.correctMatchScore(matchId, newScore, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "CORRECTION",
      entityId: matchId,
      action: "CORRECT_OFFICIAL_SCORE",
      actor,
      role,
      reason: reason.trim(),
      previousValue: prevScore,
      newValue: match.getScore(),
    });
    return match;
  }

  private hasDependentKnockoutPlayed(tournament: Tournament, match: Match): boolean {
    const winnerId = match.getWinnerId();
    if (!winnerId) return false;
    return tournament
      .getMatches()
      .some(
        (m) =>
          m.isKnockoutMatch &&
          m.round > match.round &&
          (m.homeParticipantId === winnerId || m.awayParticipantId === winnerId) &&
          m.getStatus() !== "SCHEDULED"
      );
  }

  private advanceKnockoutIfNeeded(tournament: Tournament, finishedMatch: Match): void {
    if (!finishedMatch.isKnockoutMatch) return;
    const winnerId = finishedMatch.getWinnerId();
    if (!winnerId) return;

    const sameRoundMatches = tournament
      .getMatches()
      .filter((m) => m.isKnockoutMatch && m.round === finishedMatch.round);
    const indexInRound = sameRoundMatches.findIndex((m) => m.id === finishedMatch.id);
    if (indexInRound === -1) return;

    const nextRoundMatches = tournament
      .getMatches()
      .filter((m) => m.isKnockoutMatch && m.round === finishedMatch.round + 1);
    const nextMatch = nextRoundMatches[Math.floor(indexInRound / 2)];
    if (!nextMatch) return;

    if (indexInRound % 2 === 0) {
      nextMatch.homeParticipantId = winnerId;
    } else {
      nextMatch.awayParticipantId = winnerId;
    }
  }

  private loadMatch(
    tournamentId: string,
    matchId: string,
    expectedVersion?: number
  ): { tournament: Tournament; match: Match } {
    const tournament = this.tournamentRepo.findById(tournamentId);
    if (!tournament) {
      throw new ValidationError(`No existe el torneo ${tournamentId}.`);
    }
    tournament.assertVersion(expectedVersion);
    const match = tournament.getMatchById(matchId);
    if (!match) {
      throw new ValidationError(`No existe el partido ${matchId} en el torneo ${tournamentId}.`);
    }
    return { tournament, match };
  }

  private assertOperator(role: UserRole): void {
    if (role !== "ORGANIZER" && role !== "REFEREE") {
      throw new AuthorizationError(
        "Operación restringida a Organizador o Planillero/Árbitro."
      );
    }
  }
}

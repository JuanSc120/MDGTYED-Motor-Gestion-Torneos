import { Tournament } from "@/domain/entities/Tournament";
import {
  ScoringStrategyKey,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  UserRole,
} from "@/domain/entities/types";
import {
  AuthorizationError,
  InvalidStateTransitionError,
  ValidationError,
} from "@/domain/errors/DomainError";
import { StandingEntry } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";
import { StandingsEngine } from "./StandingsEngine";

export interface RuleChangeRequest {
  scoringStrategyKey?: ScoringStrategyKey;
  tieBreakOrder?: TieBreakStrategyKey[];
  statisticsStrategyKey?: StatisticsStrategyKey;
}

export interface RuleChangePreview {
  currentStandings: StandingEntry[];
  proposedStandings: StandingEntry[];
  altersStartedKnockout: boolean;
}

export class RulesService {
  constructor(
    private readonly tournamentRepo: ITournamentRepository,
    private readonly standingsEngine: StandingsEngine,
    private readonly auditService: AuditLogService
  ) {}

  public previewRuleChange(
    tournamentId: string,
    request: RuleChangeRequest
  ): RuleChangePreview {
    const tournament = this.getOrThrow(tournamentId);
    const nextScoring = request.scoringStrategyKey ?? tournament.rules.scoringStrategyKey;
    const nextTieBreak = request.tieBreakOrder ?? [...tournament.rules.tieBreakOrder];

    tournament.rules.withUpdatedStrategies({
      scoringStrategyKey: nextScoring,
      tieBreakOrder: nextTieBreak,
      statisticsStrategyKey: request.statisticsStrategyKey,
    });

    const currentStandings = this.standingsEngine.calculateStandings(tournament);
    const proposedStandings = this.standingsEngine.calculateStandings(tournament, {
      overrideScoringKey: nextScoring,
      overrideTieBreakOrder: nextTieBreak,
    });

    const altersStartedKnockout = this.checkKnockoutImpact(
      tournament,
      currentStandings,
      proposedStandings
    );

    return {
      currentStandings,
      proposedStandings,
      altersStartedKnockout,
    };
  }

  public applyRuleChange(
    tournamentId: string,
    request: RuleChangeRequest,
    actor: string,
    role: UserRole,
    reason: string,
    expectedVersion?: number
  ): { tournament: Tournament; standings: StandingEntry[] } {
    if (role !== "ORGANIZER") {
      throw new AuthorizationError(
        "Solo un Organizador autorizado puede modificar las estrategias del torneo."
      );
    }
    if (!reason.trim()) {
      throw new ValidationError("Debe ingresar una justificación para el cambio de reglas.");
    }

    const tournament = this.getOrThrow(tournamentId);
    tournament.assertVersion(expectedVersion);

    if (tournament.getStatus() === "FINALIZED") {
      throw new InvalidStateTransitionError(
        "No se pueden modificar las reglas de un torneo Finalizado."
      );
    }

    const snapshot = this.tournamentRepo.exportSnapshot();
    const previousRules = {
      scoringStrategyKey: tournament.rules.scoringStrategyKey,
      tieBreakOrder: [...tournament.rules.tieBreakOrder],
      statisticsStrategyKey: tournament.rules.statisticsStrategyKey,
      version: tournament.rules.version,
    };

    try {
      const preview = this.previewRuleChange(tournamentId, request);
      if (preview.altersStartedKnockout) {
        throw new InvalidStateTransitionError(
          "Cambio rechazado: altera los clasificados de una fase eliminatoria ya iniciada."
        );
      }

      const newRules = tournament.rules.withUpdatedStrategies({
        scoringStrategyKey: request.scoringStrategyKey,
        tieBreakOrder: request.tieBreakOrder,
        statisticsStrategyKey: request.statisticsStrategyKey,
      });

      tournament.updateRules(newRules, expectedVersion);
      const recalculated = this.standingsEngine.calculateStandings(tournament);
      this.tournamentRepo.save(tournament);

      this.auditService.record({
        tournamentId,
        entityType: "RULES",
        entityId: tournamentId,
        action: "UPDATE_STRATEGIES",
        actor,
        role,
        reason: reason.trim(),
        previousValue: previousRules,
        newValue: {
          scoringStrategyKey: newRules.scoringStrategyKey,
          tieBreakOrder: [...newRules.tieBreakOrder],
          statisticsStrategyKey: newRules.statisticsStrategyKey,
          version: newRules.version,
        },
      });

      return { tournament, standings: recalculated };
    } catch (error) {
      this.tournamentRepo.importSnapshot(snapshot);
      throw error;
    }
  }

  private checkKnockoutImpact(
    tournament: Tournament,
    current: StandingEntry[],
    proposed: StandingEntry[]
  ): boolean {
    const knockoutMatches = tournament.getMatches().filter((m) => m.isKnockoutMatch);
    const knockoutStarted = knockoutMatches.some(
      (m) => !m.isBye && m.getStatus() !== "SCHEDULED"
    );
    if (!knockoutStarted) return false;

    if (tournament.format === "GROUPS_PLAYOFFS") {
      const groupPhase = tournament.phases.find((p) => p.type === "GROUP");
      const groupCount = groupPhase?.groupCount ?? 2;
      const qualifiersPerGroup = groupPhase?.qualifiersPerGroup ?? 2;
      const totalQualifiers = groupCount * qualifiersPerGroup;

      const currentQualifiers = current
        .slice(0, totalQualifiers)
        .map((s) => s.participantId)
        .sort()
        .join(",");
      const proposedQualifiers = proposed
        .slice(0, totalQualifiers)
        .map((s) => s.participantId)
        .sort()
        .join(",");
      return currentQualifiers !== proposedQualifiers;
    }

    return false;
  }

  private getOrThrow(id: string): Tournament {
    const t = this.tournamentRepo.findById(id);
    if (!t) {
      throw new ValidationError(`No existe el torneo ${id}.`);
    }
    return t;
  }
}

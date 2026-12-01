import type { Match } from "@/domain/entities/Match";
import type { MatchEvent } from "@/domain/entities/MatchEvent";
import type { Tournament } from "@/domain/entities/Tournament";
import { MODALITY_ALLOWED_EVENTS, MatchScore, MatchStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError, ValidationError } from "@/domain/errors/DomainError";
import { IMatchState } from "./IMatchState";
import { HalftimeMatchState } from "./HalftimeMatchState";
import { SuspendedMatchState } from "./SuspendedMatchState";
import { FinishedMatchState } from "./FinishedMatchState";

export class LiveMatchState implements IMatchState {
  public readonly name: MatchStatusName = "LIVE";

  public start(): void {
    throw new InvalidStateTransitionError("El partido ya se encuentra En Vivo.");
  }

  public halftime(match: Match, tournament: Tournament): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `Operación bloqueada: el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    if (!tournament.rules.allowsHalftime) {
      throw new InvalidStateTransitionError(
        `La modalidad ${tournament.modality} no admite entretiempo.`
      );
    }
    match.setState(new HalftimeMatchState());
  }

  public resume(): void {
    throw new InvalidStateTransitionError("El partido ya está En Vivo.");
  }

  public suspend(match: Match, reason: string): void {
    if (!reason.trim()) {
      throw new ValidationError("Debe registrar un motivo para suspender el partido.");
    }
    match.setSuspensionReason(reason.trim());
    match.setState(new SuspendedMatchState(this));
  }

  public recover(): void {
    throw new InvalidStateTransitionError("El partido no está Suspendido.");
  }

  public finish(match: Match, tournament: Tournament): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `No se puede finalizar el partido mientras el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    const current = match.getScore();
    LiveMatchState.validateScoreForTournament(current, tournament, match.isKnockoutMatch);
    match.setInternalScore({ ...current, isOfficial: true });
    match.setState(new FinishedMatchState());
  }

  public updateScore(
    match: Match,
    score: Omit<MatchScore, "isOfficial">,
    tournament: Tournament
  ): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `Operación bloqueada: el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    LiveMatchState.validateScoreForModality(score, tournament);
    match.setInternalScore({ ...score, isOfficial: false });
  }

  public addEvent(match: Match, event: MatchEvent, tournament: Tournament): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `Operación bloqueada: el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    const allowedEvents = MODALITY_ALLOWED_EVENTS[tournament.modality];
    if (!allowedEvents.includes(event.type)) {
      throw new ValidationError(
        `El evento ${event.type} no es compatible con la modalidad ${tournament.modality}.`
      );
    }
    if (
      event.participantId !== match.homeParticipantId &&
      event.participantId !== match.awayParticipantId
    ) {
      throw new ValidationError("El participante del evento no corresponde a este partido.");
    }
    if (event.playerId) {
      const participant = tournament.getParticipantById(event.participantId);
      if (!participant || !participant.hasPlayer(event.playerId)) {
        throw new ValidationError(
          "El jugador asociado al evento no pertenece al participante habilitado en el torneo."
        );
      }
    }
    match.appendEvent(event);
  }

  public static validateScoreForModality(
    score: Omit<MatchScore, "isOfficial">,
    tournament: Tournament
  ): void {
    if (!Number.isInteger(score.home) || !Number.isInteger(score.away)) {
      throw new ValidationError("Los marcadores deben ser números enteros.");
    }
    if (score.home < 0 || score.away < 0) {
      throw new ValidationError("El marcador no puede contener valores negativos.");
    }
    if (tournament.modality === "SETS") {
      if (!score.sets || score.sets.length === 0) {
        throw new ValidationError("La modalidad por sets requiere registrar el detalle por sets.");
      }
      for (const s of score.sets) {
        if (!Number.isInteger(s.home) || !Number.isInteger(s.away) || s.home < 0 || s.away < 0) {
          throw new ValidationError("Los puntos de cada set deben ser enteros no negativos.");
        }
        if (s.home === s.away) {
          throw new ValidationError("Un set no puede finalizar empatado.");
        }
      }
    }
  }

  public static validateScoreForTournament(
    score: Omit<MatchScore, "isOfficial">,
    tournament: Tournament,
    isKnockoutMatch: boolean
  ): void {
    LiveMatchState.validateScoreForModality(score, tournament);
    if ((!tournament.rules.allowsDraw || isKnockoutMatch) && score.home === score.away) {
      throw new ValidationError(
        "Este encuentro no puede finalizar en empate según la modalidad o fase eliminatoria."
      );
    }
  }
}

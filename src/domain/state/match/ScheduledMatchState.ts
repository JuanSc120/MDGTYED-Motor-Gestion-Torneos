import type { Match } from "@/domain/entities/Match";
import type { MatchEvent } from "@/domain/entities/MatchEvent";
import type { Tournament } from "@/domain/entities/Tournament";
import type { MatchStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError, ValidationError } from "@/domain/errors/DomainError";
import { IMatchState } from "./IMatchState";
import { LiveMatchState } from "./LiveMatchState";
import { SuspendedMatchState } from "./SuspendedMatchState";

export class ScheduledMatchState implements IMatchState {
  public readonly name: MatchStatusName = "SCHEDULED";

  public start(match: Match, tournament: Tournament): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `No se puede iniciar el partido mientras el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    if (!match.homeParticipantId || !match.awayParticipantId) {
      throw new InvalidStateTransitionError(
        "No se puede iniciar el partido sin ambos participantes definidos."
      );
    }
    match.setState(new LiveMatchState());
  }

  public halftime(): void {
    throw new InvalidStateTransitionError(
      "Un partido Programado no puede pasar directamente a Entretiempo."
    );
  }

  public resume(): void {
    throw new InvalidStateTransitionError(
      "Un partido Programado no puede reanudarse sin haber iniciado."
    );
  }

  public suspend(match: Match, reason: string): void {
    if (!reason.trim()) {
      throw new ValidationError("Debe registrar un motivo para suspender el partido.");
    }
    match.setSuspensionReason(reason.trim());
    match.setState(new SuspendedMatchState(this));
  }

  public recover(): void {
    throw new InvalidStateTransitionError("El partido no se encuentra Suspendido.");
  }

  public finish(): void {
    throw new InvalidStateTransitionError(
      "No se puede finalizar un partido Programado sin iniciarlo."
    );
  }

  public updateScore(): void {
    throw new InvalidStateTransitionError(
      "No se puede registrar marcador en un partido Programado."
    );
  }

  public addEvent(_match: Match, _event: MatchEvent, _tournament: Tournament): void {
    throw new InvalidStateTransitionError(
      "No se pueden registrar eventos en un partido Programado."
    );
  }
}

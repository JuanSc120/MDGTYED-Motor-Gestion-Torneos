import type { Match } from "@/domain/entities/Match";
import type { MatchEvent } from "@/domain/entities/MatchEvent";
import type { Tournament } from "@/domain/entities/Tournament";
import type { MatchScore, MatchStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError, ValidationError } from "@/domain/errors/DomainError";
import { IMatchState } from "./IMatchState";
import { LiveMatchState } from "./LiveMatchState";
import { SuspendedMatchState } from "./SuspendedMatchState";

export class HalftimeMatchState implements IMatchState {
  public readonly name: MatchStatusName = "HALFTIME";

  public start(): void {
    throw new InvalidStateTransitionError("El partido ya inició y está en Entretiempo.");
  }

  public halftime(): void {
    throw new InvalidStateTransitionError("El partido ya se encuentra en Entretiempo.");
  }

  public resume(match: Match, tournament: Tournament): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `No se puede reanudar el partido mientras el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    match.setState(new LiveMatchState());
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
      "Debe reanudar el partido antes de finalizarlo desde Entretiempo."
    );
  }

  public updateScore(_match: Match, _score: Omit<MatchScore, "isOfficial">): void {
    throw new InvalidStateTransitionError(
      "No se puede modificar el marcador durante el Entretiempo."
    );
  }

  public addEvent(_match: Match, _event: MatchEvent): void {
    throw new InvalidStateTransitionError(
      "No se pueden registrar eventos durante el Entretiempo."
    );
  }
}

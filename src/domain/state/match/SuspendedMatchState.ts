import type { Match } from "@/domain/entities/Match";
import type { MatchEvent } from "@/domain/entities/MatchEvent";
import type { Tournament } from "@/domain/entities/Tournament";
import type { MatchScore, MatchStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError } from "@/domain/errors/DomainError";
import { IMatchState } from "./IMatchState";

export class SuspendedMatchState implements IMatchState {
  public readonly name: MatchStatusName = "SUSPENDED";
  private readonly previousState: IMatchState;

  constructor(previousState: IMatchState) {
    this.previousState = previousState;
  }

  public getPreviousStateName(): MatchStatusName {
    return this.previousState.name;
  }

  public start(): void {
    throw new InvalidStateTransitionError(
      "Un partido Suspendido debe recuperarse mediante recover(), no iniciarse directamente."
    );
  }

  public halftime(): void {
    throw new InvalidStateTransitionError("Operación no permitida en estado Suspendido.");
  }

  public resume(): void {
    throw new InvalidStateTransitionError(
      "Use recover() para restaurar el estado previo del partido Suspendido."
    );
  }

  public suspend(): void {
    throw new InvalidStateTransitionError("El partido ya se encuentra Suspendido.");
  }

  public recover(match: Match, tournament: Tournament): void {
    if (!tournament.canOperateMatches()) {
      throw new InvalidStateTransitionError(
        `No se puede recuperar el partido mientras el torneo está en estado ${tournament.getStatus()}.`
      );
    }
    match.setSuspensionReason(undefined);
    match.setState(this.previousState);
  }

  public finish(): void {
    throw new InvalidStateTransitionError("No se puede finalizar un partido Suspendido.");
  }

  public updateScore(_match: Match, _score: Omit<MatchScore, "isOfficial">): void {
    throw new InvalidStateTransitionError("No se puede actualizar marcador en estado Suspendido.");
  }

  public addEvent(_match: Match, _event: MatchEvent): void {
    throw new InvalidStateTransitionError("No se pueden registrar eventos en estado Suspendido.");
  }
}

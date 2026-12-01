import type { Match } from "@/domain/entities/Match";
import type { MatchEvent } from "@/domain/entities/MatchEvent";
import type { MatchScore, MatchStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError } from "@/domain/errors/DomainError";
import { IMatchState } from "./IMatchState";

export class FinishedMatchState implements IMatchState {
  public readonly name: MatchStatusName = "FINISHED";

  public start(): void {
    throw new InvalidStateTransitionError(
      "Un partido Finalizado es inmutable y no puede reiniciarse."
    );
  }

  public halftime(): void {
    throw new InvalidStateTransitionError("El partido ya está Finalizado.");
  }

  public resume(): void {
    throw new InvalidStateTransitionError("El partido ya está Finalizado.");
  }

  public suspend(): void {
    throw new InvalidStateTransitionError("No se puede suspender un partido Finalizado.");
  }

  public recover(): void {
    throw new InvalidStateTransitionError("No se puede recuperar un partido Finalizado.");
  }

  public finish(): void {
    throw new InvalidStateTransitionError("El partido ya se encuentra Finalizado.");
  }

  public updateScore(_match: Match, _score: Omit<MatchScore, "isOfficial">): void {
    throw new InvalidStateTransitionError(
      "No se puede editar normalmente el marcador de un partido Finalizado; requiere corrección autorizada."
    );
  }

  public addEvent(_match: Match, _event: MatchEvent): void {
    throw new InvalidStateTransitionError(
      "No se pueden registrar eventos ordinarios en un partido Finalizado."
    );
  }
}

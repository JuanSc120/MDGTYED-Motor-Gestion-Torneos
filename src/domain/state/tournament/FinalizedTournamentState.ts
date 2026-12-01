import type { Match } from "@/domain/entities/Match";
import type { Participant } from "@/domain/entities/Participant";
import type { Tournament } from "@/domain/entities/Tournament";
import type { TournamentRules } from "@/domain/entities/TournamentRules";
import type { MatchScore, TournamentStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError } from "@/domain/errors/DomainError";
import { ITournamentState } from "./ITournamentState";

export class FinalizedTournamentState implements ITournamentState {
  public readonly name: TournamentStatusName = "FINALIZED";

  public canOperateMatches(): boolean {
    return false;
  }

  public openRegistration(): void {
    throw new InvalidStateTransitionError(
      "El torneo está Finalizado y es inmutable."
    );
  }

  public closeRegistration(): void {
    throw new InvalidStateTransitionError("El torneo está Finalizado.");
  }

  public reopenRegistration(): void {
    throw new InvalidStateTransitionError("El torneo está Finalizado.");
  }

  public registerParticipant(_tournament: Tournament, _participant: Participant): void {
    throw new InvalidStateTransitionError(
      "Operación rechazada: el torneo está Finalizado."
    );
  }

  public removeParticipant(_tournament: Tournament, _participantId: string): void {
    throw new InvalidStateTransitionError("Operación rechazada: el torneo está Finalizado.");
  }

  public setMatches(_tournament: Tournament, _matches: Match[]): void {
    throw new InvalidStateTransitionError("Operación rechazada: el torneo está Finalizado.");
  }

  public startTournament(): void {
    throw new InvalidStateTransitionError(
      "Operación rechazada: un torneo Finalizado no puede reiniciarse."
    );
  }

  public pauseTournament(): void {
    throw new InvalidStateTransitionError("Operación rechazada: el torneo está Finalizado.");
  }

  public resumeTournament(): void {
    throw new InvalidStateTransitionError("Operación rechazada: el torneo está Finalizado.");
  }

  public finalizeTournament(): void {
    throw new InvalidStateTransitionError("El torneo ya se encuentra Finalizado.");
  }

  public updateRules(_tournament: Tournament, _rules: TournamentRules): void {
    throw new InvalidStateTransitionError(
      "Operación rechazada: no se puede modificar la configuración deportiva de un torneo Finalizado."
    );
  }

  public correctMatchScore(
    _tournament: Tournament,
    _matchId: string,
    _score: Omit<MatchScore, "isOfficial">
  ): void {
    throw new InvalidStateTransitionError(
      "Operación rechazada: no se pueden corregir resultados de un torneo Finalizado."
    );
  }
}

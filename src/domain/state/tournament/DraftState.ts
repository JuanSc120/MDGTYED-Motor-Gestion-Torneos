import type { Match } from "@/domain/entities/Match";
import type { Participant } from "@/domain/entities/Participant";
import type { Tournament } from "@/domain/entities/Tournament";
import type { TournamentRules } from "@/domain/entities/TournamentRules";
import type { MatchScore, TournamentStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError } from "@/domain/errors/DomainError";
import { ITournamentState } from "./ITournamentState";
import { RegistrationOpenState } from "./RegistrationOpenState";

export class DraftState implements ITournamentState {
  public readonly name: TournamentStatusName = "DRAFT";

  public canOperateMatches(): boolean {
    return false;
  }

  public openRegistration(tournament: Tournament): void {
    tournament.setRegistrationClosed(false);
    tournament.setState(new RegistrationOpenState());
  }

  public closeRegistration(): void {
    throw new InvalidStateTransitionError(
      "No se pueden cerrar inscripciones desde Borrador sin haberlas abierto primero."
    );
  }

  public reopenRegistration(): void {
    throw new InvalidStateTransitionError(
      "Las inscripciones aún no han sido abiertas en estado Borrador."
    );
  }

  public registerParticipant(_tournament: Tournament, _participant: Participant): void {
    throw new InvalidStateTransitionError(
      "No se pueden inscribir participantes mientras el torneo está en Borrador."
    );
  }

  public removeParticipant(_tournament: Tournament, _participantId: string): void {
    throw new InvalidStateTransitionError(
      "No se pueden retirar participantes en estado Borrador."
    );
  }

  public setMatches(_tournament: Tournament, _matches: Match[]): void {
    throw new InvalidStateTransitionError(
      "Debe abrir y cerrar inscripciones antes de generar el fixture."
    );
  }

  public startTournament(): void {
    throw new InvalidStateTransitionError(
      "No se puede iniciar un torneo directamente desde Borrador."
    );
  }

  public pauseTournament(): void {
    throw new InvalidStateTransitionError("No se puede pausar un torneo en Borrador.");
  }

  public resumeTournament(): void {
    throw new InvalidStateTransitionError("No se puede reanudar un torneo en Borrador.");
  }

  public finalizeTournament(): void {
    throw new InvalidStateTransitionError("No se puede finalizar un torneo en Borrador.");
  }

  public updateRules(tournament: Tournament, rules: TournamentRules): void {
    tournament.setInternalRules(rules);
  }

  public correctMatchScore(
    _tournament: Tournament,
    _matchId: string,
    _score: Omit<MatchScore, "isOfficial">
  ): void {
    throw new InvalidStateTransitionError("No hay partidos oficiales en estado Borrador.");
  }
}

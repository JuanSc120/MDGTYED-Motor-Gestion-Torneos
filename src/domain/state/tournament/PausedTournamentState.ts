import type { Match } from "@/domain/entities/Match";
import type { Participant } from "@/domain/entities/Participant";
import type { Tournament } from "@/domain/entities/Tournament";
import type { TournamentRules } from "@/domain/entities/TournamentRules";
import type { MatchScore, TournamentStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError } from "@/domain/errors/DomainError";
import { ITournamentState } from "./ITournamentState";
import { InProgressTournamentState } from "./InProgressTournamentState";

export class PausedTournamentState implements ITournamentState {
  public readonly name: TournamentStatusName = "PAUSED";

  public canOperateMatches(): boolean {
    return false;
  }

  public openRegistration(): void {
    throw new InvalidStateTransitionError(
      "Operación rechazada: el torneo está Pausado."
    );
  }

  public closeRegistration(): void {
    throw new InvalidStateTransitionError("Operación rechazada: el torneo está Pausado.");
  }

  public reopenRegistration(): void {
    throw new InvalidStateTransitionError("Operación rechazada: el torneo está Pausado.");
  }

  public registerParticipant(_tournament: Tournament, _participant: Participant): void {
    throw new InvalidStateTransitionError(
      "Operación bloqueada: no se admiten inscripciones en un torneo Pausado."
    );
  }

  public removeParticipant(_tournament: Tournament, _participantId: string): void {
    throw new InvalidStateTransitionError("Operación bloqueada: el torneo está Pausado.");
  }

  public setMatches(_tournament: Tournament, _matches: Match[]): void {
    throw new InvalidStateTransitionError("Operación bloqueada: el torneo está Pausado.");
  }

  public startTournament(): void {
    throw new InvalidStateTransitionError(
      "El torneo está Pausado; utilice reanudar para volver a En Curso."
    );
  }

  public pauseTournament(): void {
    throw new InvalidStateTransitionError("El torneo ya se encuentra Pausado.");
  }

  public resumeTournament(tournament: Tournament): void {
    tournament.setState(new InProgressTournamentState());
  }

  public finalizeTournament(): void {
    throw new InvalidStateTransitionError(
      "No se puede finalizar directamente desde Pausado; reanude el torneo a En Curso."
    );
  }

  public updateRules(tournament: Tournament, rules: TournamentRules): void {
    tournament.setInternalRules(rules);
  }

  public correctMatchScore(
    _tournament: Tournament,
    _matchId: string,
    _score: Omit<MatchScore, "isOfficial">
  ): void {
    throw new InvalidStateTransitionError(
      "Las correcciones deportivas están bloqueadas mientras el torneo está Pausado."
    );
  }
}

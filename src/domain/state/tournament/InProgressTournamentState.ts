import type { Match } from "@/domain/entities/Match";
import type { Participant } from "@/domain/entities/Participant";
import type { Tournament } from "@/domain/entities/Tournament";
import type { TournamentRules } from "@/domain/entities/TournamentRules";
import type { MatchScore, TournamentStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError, ValidationError } from "@/domain/errors/DomainError";
import { LiveMatchState } from "@/domain/state/match/LiveMatchState";
import { ITournamentState } from "./ITournamentState";
import { PausedTournamentState } from "./PausedTournamentState";
import { FinalizedTournamentState } from "./FinalizedTournamentState";

export class InProgressTournamentState implements ITournamentState {
  public readonly name: TournamentStatusName = "IN_PROGRESS";

  public canOperateMatches(): boolean {
    return true;
  }

  public openRegistration(): void {
    throw new InvalidStateTransitionError(
      "No se pueden abrir inscripciones cuando el torneo está En Curso."
    );
  }

  public closeRegistration(): void {
    throw new InvalidStateTransitionError("Las inscripciones ya fueron cerradas.");
  }

  public reopenRegistration(): void {
    throw new InvalidStateTransitionError(
      "No se pueden reabrir inscripciones con el torneo En Curso."
    );
  }

  public registerParticipant(_tournament: Tournament, _participant: Participant): void {
    throw new InvalidStateTransitionError(
      "No se permiten nuevas inscripciones con el torneo En Curso."
    );
  }

  public removeParticipant(_tournament: Tournament, _participantId: string): void {
    throw new InvalidStateTransitionError(
      "No se pueden retirar participantes con el torneo En Curso."
    );
  }

  public setMatches(_tournament: Tournament, _matches: Match[]): void {
    throw new InvalidStateTransitionError(
      "No se puede regenerar el fixture completo con el torneo En Curso."
    );
  }

  public startTournament(): void {
    throw new InvalidStateTransitionError("El torneo ya se encuentra En Curso.");
  }

  public pauseTournament(tournament: Tournament): void {
    tournament.setState(new PausedTournamentState());
  }

  public resumeTournament(): void {
    throw new InvalidStateTransitionError("El torneo ya se encuentra En Curso.");
  }

  public finalizeTournament(tournament: Tournament): void {
    const matches = tournament.getMatches();
    if (matches.length === 0) {
      throw new InvalidStateTransitionError("No se puede finalizar un torneo sin partidos.");
    }
    const pendingMatches = matches.filter((m) => !m.isFinished());
    if (pendingMatches.length > 0) {
      throw new InvalidStateTransitionError(
        `No se puede finalizar el torneo: quedan ${pendingMatches.length} encuentro(s) sin finalizar.`
      );
    }
    const unresolvedKnockout = matches.some(
      (m) => !m.isBye && m.isKnockoutMatch && m.getWinnerId() === null
    );
    if (unresolvedKnockout) {
      throw new InvalidStateTransitionError(
        "No se puede finalizar el torneo: existen llaves eliminatorias empatadas sin ganador."
      );
    }
    tournament.setState(new FinalizedTournamentState());
  }

  public updateRules(tournament: Tournament, rules: TournamentRules): void {
    tournament.setInternalRules(rules);
  }

  public correctMatchScore(
    tournament: Tournament,
    matchId: string,
    score: Omit<MatchScore, "isOfficial">
  ): void {
    const match = tournament.getMatchById(matchId);
    if (!match) {
      throw new ValidationError(`No se encontró el partido ${matchId} en el torneo.`);
    }
    if (!match.isFinished()) {
      throw new InvalidStateTransitionError(
        "Solo los partidos Finalizados requieren corrección autorizada de resultado oficial."
      );
    }
    LiveMatchState.validateScoreForTournament(score, tournament, match.isKnockoutMatch);
    match.setInternalScore({ ...score, isOfficial: true });
  }
}

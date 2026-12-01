import type { Match } from "@/domain/entities/Match";
import type { Participant } from "@/domain/entities/Participant";
import type { Tournament } from "@/domain/entities/Tournament";
import type { TournamentRules } from "@/domain/entities/TournamentRules";
import type { MatchScore, TournamentStatusName } from "@/domain/entities/types";
import { InvalidStateTransitionError, ValidationError } from "@/domain/errors/DomainError";
import { ITournamentState } from "./ITournamentState";
import { InProgressTournamentState } from "./InProgressTournamentState";

export class RegistrationOpenState implements ITournamentState {
  public readonly name: TournamentStatusName = "REGISTRATION_OPEN";

  public canOperateMatches(): boolean {
    return false;
  }

  public openRegistration(tournament: Tournament): void {
    if (!tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError("Las inscripciones ya se encuentran abiertas.");
    }
    this.reopenRegistration(tournament);
  }

  public closeRegistration(tournament: Tournament): void {
    if (tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError("Las inscripciones ya se encuentran cerradas.");
    }
    const count = tournament.getParticipants().length;
    if (count < tournament.capacity.min) {
      throw new ValidationError(
        `Cupo insuficiente para cerrar inscripciones: se requieren al menos ${tournament.capacity.min} participantes (actual: ${count}).`
      );
    }
    tournament.setRegistrationClosed(true);
  }

  public reopenRegistration(tournament: Tournament): void {
    if (!tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError("Las inscripciones ya están abiertas.");
    }
    if (tournament.getMatches().length > 0) {
      throw new InvalidStateTransitionError(
        "No se pueden reabrir inscripciones porque ya existe un fixture confirmado."
      );
    }
    tournament.setRegistrationClosed(false);
  }

  public registerParticipant(tournament: Tournament, participant: Participant): void {
    if (tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError(
        "Las inscripciones están cerradas; no se permiten nuevos registros."
      );
    }
    const existing = tournament.getParticipants();
    if (existing.length >= tournament.capacity.max) {
      throw new ValidationError(
        `Capacidad máxima alcanzada (${tournament.capacity.max} participantes).`
      );
    }
    const duplicated = existing.some(
      (p) =>
        p.id.toLowerCase() === participant.id.toLowerCase() ||
        p.name.toLowerCase() === participant.name.toLowerCase()
    );
    if (duplicated) {
      throw new ValidationError(
        `El participante "${participant.name}" (${participant.id}) ya está inscrito en el torneo.`
      );
    }
    tournament.addInternalParticipant(participant);
  }

  public removeParticipant(tournament: Tournament, participantId: string): void {
    if (tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError(
        "No se pueden retirar participantes con inscripciones cerradas."
      );
    }
    tournament.removeInternalParticipant(participantId);
  }

  public setMatches(tournament: Tournament, matches: Match[]): void {
    if (!tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError(
        "Debe cerrar las inscripciones antes de generar el calendario de partidos."
      );
    }
    if (tournament.getMatches().some((m) => m.getStatus() !== "SCHEDULED" && !m.isBye)) {
      throw new InvalidStateTransitionError(
        "No se puede regenerar el fixture porque hay partidos iniciados."
      );
    }
    if (matches.length === 0) {
      throw new ValidationError("El fixture generado debe contener al menos un encuentro.");
    }
    tournament.setInternalMatches(matches);
  }

  public startTournament(tournament: Tournament): void {
    if (!tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError(
        "Debe cerrar las inscripciones antes de iniciar el torneo."
      );
    }
    if (tournament.getMatches().length === 0) {
      throw new InvalidStateTransitionError(
        "Debe generar un fixture válido antes de iniciar el torneo."
      );
    }
    tournament.setState(new InProgressTournamentState());
  }

  public pauseTournament(): void {
    throw new InvalidStateTransitionError(
      "No se puede pausar un torneo que aún no ha iniciado."
    );
  }

  public resumeTournament(): void {
    throw new InvalidStateTransitionError("El torneo aún no está En Curso ni Pausado.");
  }

  public finalizeTournament(): void {
    throw new InvalidStateTransitionError(
      "No se puede finalizar un torneo que no ha pasado por ejecución."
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
      "No existen resultados oficiales para corregir antes de iniciar el torneo."
    );
  }
}

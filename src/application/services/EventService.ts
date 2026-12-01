import { MatchEvent } from "@/domain/entities/MatchEvent";
import { MatchEventType, UserRole } from "@/domain/entities/types";
import { AuthorizationError, ValidationError } from "@/domain/errors/DomainError";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";

export interface RegisterEventInput {
  id?: string;
  tournamentId: string;
  matchId: string;
  participantId: string;
  playerId?: string;
  type: MatchEventType;
  minuteOrPeriod: number;
  value?: number;
}

export class EventService {
  constructor(
    private readonly tournamentRepo: ITournamentRepository,
    private readonly auditService: AuditLogService
  ) {}

  public registerEvent(
    input: RegisterEventInput,
    actor: string,
    role: UserRole
  ): MatchEvent {
    if (role !== "ORGANIZER" && role !== "REFEREE") {
      throw new AuthorizationError(
        "Solo Organizador o Planillero/Árbitro pueden registrar eventos deportivos."
      );
    }
    const tournament = this.tournamentRepo.findById(input.tournamentId);
    if (!tournament) {
      throw new ValidationError(`No existe el torneo ${input.tournamentId}.`);
    }
    const match = tournament.getMatchById(input.matchId);
    if (!match) {
      throw new ValidationError(`No existe el partido ${input.matchId}.`);
    }

    const event = new MatchEvent({
      id:
        input.id ??
        `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      matchId: input.matchId,
      participantId: input.participantId,
      playerId: input.playerId,
      type: input.type,
      minuteOrPeriod: input.minuteOrPeriod,
      value: input.value,
    });

    match.addEvent(event, tournament);
    this.tournamentRepo.save(tournament);

    this.auditService.record({
      tournamentId: input.tournamentId,
      entityType: "MATCH",
      entityId: input.matchId,
      action: "REGISTER_EVENT",
      actor,
      role,
      reason: `Evento ${event.type} en minuto/periodo ${event.minuteOrPeriod}`,
      newValue: {
        eventId: event.id,
        type: event.type,
        participantId: event.participantId,
        playerId: event.playerId,
      },
    });

    return event;
  }
}

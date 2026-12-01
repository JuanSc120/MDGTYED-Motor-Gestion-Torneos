import { Participant } from "@/domain/entities/Participant";
import { Tournament } from "@/domain/entities/Tournament";
import { UserRole } from "@/domain/entities/types";
import { AuthorizationError, ValidationError } from "@/domain/errors/DomainError";
import { GroupStageGenerator } from "@/domain/fixture/GroupStageGenerator";
import { IFixtureGenerator } from "@/domain/fixture/IFixtureGenerator";
import { KnockoutGenerator } from "@/domain/fixture/KnockoutGenerator";
import { RoundRobinGenerator } from "@/domain/fixture/RoundRobinGenerator";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";

export class ParticipantService {
  private readonly generators: Record<Tournament["format"], IFixtureGenerator> = {
    LEAGUE: new RoundRobinGenerator(),
    KNOCKOUT: new KnockoutGenerator(),
    GROUPS_PLAYOFFS: new GroupStageGenerator(),
  };

  constructor(
    private readonly tournamentRepo: ITournamentRepository,
    private readonly auditService: AuditLogService
  ) {}

  public openRegistration(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.openRegistration(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "OPEN_REGISTRATION",
      actor,
      role,
      reason: "Apertura de inscripciones",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public registerParticipant(
    tournamentId: string,
    participant: Participant,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.registerParticipant(participant, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: participant.id,
      action: "REGISTER_PARTICIPANT",
      actor,
      role,
      reason: `Inscripción de ${participant.name}`,
      newValue: { id: participant.id, name: participant.name },
    });
    return tournament;
  }

  public removeParticipant(
    tournamentId: string,
    participantId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.removeParticipant(participantId, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: participantId,
      action: "REMOVE_PARTICIPANT",
      actor,
      role,
      reason: `Retiro de participante ${participantId}`,
    });
    return tournament;
  }

  public closeRegistration(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.closeRegistration(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "CLOSE_REGISTRATION",
      actor,
      role,
      reason: "Cierre de inscripciones",
    });
    return tournament;
  }

  public reopenRegistration(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.reopenRegistration(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "REOPEN_REGISTRATION",
      actor,
      role,
      reason: "Reapertura de inscripciones",
    });
    return tournament;
  }

  public generateFixture(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const generator = this.generators[tournament.format];
    const matches = generator.generate({
      tournamentId: tournament.id,
      participants: tournament.getParticipants(),
      phases: tournament.phases,
    });
    tournament.setMatches(matches, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "GENERATE_FIXTURE",
      actor,
      role,
      reason: `Generación automática de fixture (${tournament.format})`,
      newValue: { matchCount: matches.length },
    });
    return tournament;
  }

  public startTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.startTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "START_TOURNAMENT",
      actor,
      role,
      reason: "Inicio oficial del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public pauseTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    reason: string,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.pauseTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "PAUSE_TOURNAMENT",
      actor,
      role,
      reason: reason || "Pausa administrativa del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public resumeTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.resumeTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "RESUME_TOURNAMENT",
      actor,
      role,
      reason: "Reanudación del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public finalizeTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.finalizeTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "FINALIZE_TOURNAMENT",
      actor,
      role,
      reason: "Cierre definitivo del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public setPublished(
    tournamentId: string,
    published: boolean,
    actor: string,
    role: UserRole
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getIsPublished();
    tournament.setPublished(published);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: published ? "PUBLISH_TOURNAMENT" : "UNPUBLISH_TOURNAMENT",
      actor,
      role,
      reason: published ? "Publicación en portal público" : "Ocultar del portal público",
      previousValue: prev,
      newValue: published,
    });
    return tournament;
  }

  private getOrThrow(id: string): Tournament {
    const t = this.tournamentRepo.findById(id);
    if (!t) {
      throw new ValidationError(`No existe el torneo ${id}.`);
    }
    return t;
  }

  private assertOrganizer(role: UserRole): void {
    if (role !== "ORGANIZER") {
      throw new AuthorizationError(
        "Solo un Organizador / Administrador autorizado puede ejecutar esta operación."
      );
    }
  }
}

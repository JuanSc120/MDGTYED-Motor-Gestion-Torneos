import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { Tournament } from "@/domain/entities/Tournament";
import {
  DisciplineCategory,
  DisciplineId,
  DisciplineRuntimeConfig,
  LegacyTournamentFormat,
  ScoringStrategyKey,
  SeriesFormat,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
  UserRole,
} from "@/domain/entities/types";
import { AuthorizationError, ValidationError } from "@/domain/errors/DomainError";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";
import { ParticipantService } from "./ParticipantService";

export interface CreateTournamentInput {
  id?: string;
  name: string;
  organizer: string;
  isPublished: boolean;
  category: DisciplineCategory;
  disciplineId: DisciplineId;
  format: TournamentFormat | LegacyTournamentFormat;
  seriesFormat: SeriesFormat;
  maxParticipants: number;
  minParticipants?: number;
  groupsCount?: number;
  phases?: TournamentPhaseConfig[];
  scoringStrategyKey: ScoringStrategyKey;
  tieBreakOrder: TieBreakStrategyKey[];
  statisticsStrategyKey?: StatisticsStrategyKey;
  disciplineConfig?: DisciplineRuntimeConfig;
  initialParticipants?: Participant[];
  openRegistrationImmediately?: boolean;
}

export class TournamentService {
  constructor(
    private readonly tournamentRepo: ITournamentRepository,
    private readonly participantService: ParticipantService,
    private readonly auditService: AuditLogService
  ) {}

  public createTournament(
    input: CreateTournamentInput,
    actor: string,
    role: UserRole
  ): Tournament {
    if (role !== "ORGANIZER") {
      throw new AuthorizationError("Solo un Organizador puede crear torneos.");
    }

    const builder = new TournamentBuilder();
    if (input.id) {
      builder.setId(input.id);
    }

    builder
      .setBasicInfo(input.name, input.organizer, input.isPublished)
      .setDiscipline(input.category, input.disciplineId)
      .setFormat(
        input.format,
        input.seriesFormat,
        input.maxParticipants,
        input.groupsCount
      )
      .setScoringStrategy(input.scoringStrategyKey)
      .setTieBreakStrategies(input.tieBreakOrder);

    if (input.minParticipants !== undefined) {
      builder.setCapacity(input.minParticipants, input.maxParticipants);
    }
    if (input.phases && input.phases.length > 0) {
      builder.setPhases(input.phases);
    }
    if (input.statisticsStrategyKey) {
      builder.setStatisticsStrategy(input.statisticsStrategyKey);
    }
    if (input.disciplineConfig) {
      builder.setDisciplineConfig(input.disciplineConfig);
    }
    if (input.initialParticipants && input.initialParticipants.length > 0) {
      builder.addInitialParticipants(input.initialParticipants);
    }

    const tournament = builder.build();
    this.tournamentRepo.save(tournament);

    this.auditService.record({
      tournamentId: tournament.id,
      entityType: "TOURNAMENT",
      entityId: tournament.id,
      action: "BUILD_TOURNAMENT",
      actor,
      role,
      reason: `Creación de torneo "${tournament.name}" (${tournament.disciplineId} · ${tournament.format}) mediante TournamentBuilder`,
      newValue: {
        disciplineId: tournament.disciplineId,
        format: tournament.format,
        seriesFormat: tournament.seriesFormat,
        participants: tournament.getParticipants().length,
      },
    });

    if (input.openRegistrationImmediately) {
      return this.participantService.openRegistration(tournament.id, actor, role);
    }

    return tournament;
  }

  public listTournaments(filters?: {
    category?: DisciplineCategory | "ALL";
    viewerRole?: UserRole;
  }): Tournament[] {
    const all = this.tournamentRepo.findAll();
    const roleFiltered =
      filters?.viewerRole === "SPECTATOR"
        ? all.filter((t) => t.getIsPublished())
        : all;

    if (!filters?.category || filters.category === "ALL") {
      return roleFiltered;
    }
    return roleFiltered.filter((t) => t.category === filters.category);
  }

  public getTournamentById(id: string): Tournament {
    const t = this.tournamentRepo.findById(id);
    if (!t) {
      throw new ValidationError(`No existe el torneo ${id}.`);
    }
    return t;
  }

  public openRegistration(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.openRegistration(id, actor, role);
  }

  public closeRegistration(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.closeRegistration(id, actor, role);
  }

  public reopenRegistration(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.reopenRegistration(id, actor, role);
  }

  public generateFixture(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.generateFixture(id, actor, role);
  }

  public closeAndGenerateFixture(id: string, actor: string, role: UserRole): Tournament {
    const current = this.getTournamentById(id);
    if (!current.isRegistrationClosed()) {
      this.participantService.closeRegistration(id, actor, role);
    }
    return this.participantService.generateFixture(id, actor, role);
  }

  public startTournament(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.startTournament(id, actor, role);
  }

  public pauseTournament(
    id: string,
    actor: string,
    role: UserRole,
    reason: string
  ): Tournament {
    return this.participantService.pauseTournament(id, actor, role, reason);
  }

  public resumeTournament(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.resumeTournament(id, actor, role);
  }

  public finalizeTournament(id: string, actor: string, role: UserRole): Tournament {
    return this.participantService.finalizeTournament(id, actor, role);
  }

  public setPublished(
    id: string,
    published: boolean,
    actor: string,
    role: UserRole
  ): Tournament {
    return this.participantService.setPublished(id, published, actor, role);
  }
}

import { UserRole } from "@/domain/entities/types";
import {
  AuditLogEntry,
  IAuditRepository,
} from "@/infrastructure/repositories/InMemoryAuditRepository";

export interface RecordAuditParams {
  tournamentId: string;
  entityType: AuditLogEntry["entityType"];
  entityId: string;
  action: string;
  actor: string;
  role: UserRole;
  reason: string;
  previousValue?: unknown;
  newValue?: unknown;
}

export class AuditLogService {
  constructor(private readonly auditRepo: IAuditRepository) {}

  public record(params: RecordAuditParams): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      tournamentId: params.tournamentId,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      actor: params.actor,
      role: params.role,
      reason: params.reason,
      previousValue: params.previousValue,
      newValue: params.newValue,
      timestamp: new Date().toISOString(),
    };
    this.auditRepo.append(entry);
    return entry;
  }

  public getTournamentHistory(tournamentId: string): readonly AuditLogEntry[] {
    return this.auditRepo.findByTournament(tournamentId);
  }

  public getAllHistory(): readonly AuditLogEntry[] {
    return this.auditRepo.findAll();
  }
}

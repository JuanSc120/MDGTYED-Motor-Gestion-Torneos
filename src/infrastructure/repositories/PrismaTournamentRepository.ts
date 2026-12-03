import type { AuditLogRecord, PrismaClient, TournamentRecord } from "@prisma/client";
import { Tournament } from "@/domain/entities/Tournament";
import { ConcurrencyConflictError, ValidationError } from "@/domain/errors/DomainError";
import { prisma } from "@/infrastructure/database/prisma";
import { isOperatorAppRole } from "@/infrastructure/auth/roles";
import {
  InMemoryTournamentRepository,
  SerializedTournament,
} from "./InMemoryTournamentRepository";

export interface PrismaTournamentWithMeta {
  record: TournamentRecord;
  tournament: Tournament;
  serialized: SerializedTournament;
  auditLogs: AuditLogRecord[];
}

export class PrismaTournamentRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  public async listSerialized(viewerRole?: string | null): Promise<
    Array<SerializedTournament & { ownerId: string; updatedAt: string }>
  > {
    const canSeePrivate = isOperatorAppRole(viewerRole);
    const records = await this.db.tournamentRecord.findMany({
      where: canSeePrivate ? undefined : { isPublished: true },
      orderBy: { updatedAt: "desc" },
    });

    return records.map((rec) => {
      const parsed = JSON.parse(rec.payloadJson) as SerializedTournament;
      return {
        ...parsed,
        version: rec.version,
        state: rec.state as SerializedTournament["state"],
        isPublished: rec.isPublished,
        ownerId: rec.ownerId,
        updatedAt: rec.updatedAt.toISOString(),
      };
    });
  }

  public async findById(id: string): Promise<PrismaTournamentWithMeta | null> {
    const record = await this.db.tournamentRecord.findUnique({
      where: { id },
      include: {
        auditLogs: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!record) return null;

    const raw = JSON.parse(record.payloadJson) as SerializedTournament;
    raw.version = record.version;
    const tournament = InMemoryTournamentRepository.deserialize(raw);
    const serialized = InMemoryTournamentRepository.serialize(tournament);

    return {
      record,
      tournament,
      serialized,
      auditLogs: record.auditLogs,
    };
  }

  public async createWithAudit(params: {
    tournament: Tournament;
    ownerId: string;
    actorName: string;
    actorRole: string;
    reason?: string;
  }): Promise<PrismaTournamentWithMeta> {
    const serialized = InMemoryTournamentRepository.serialize(params.tournament);

    const result = await this.db.$transaction(async (tx) => {
      const record = await tx.tournamentRecord.create({
        data: {
          id: params.tournament.id,
          ownerId: params.ownerId,
          name: params.tournament.name,
          organizerName: params.tournament.organizer,
          category: params.tournament.category,
          disciplineId: params.tournament.disciplineId,
          format: params.tournament.format,
          seriesFormat: params.tournament.seriesFormat,
          state: params.tournament.getStatus(),
          isPublished: params.tournament.getIsPublished(),
          version: params.tournament.version,
          payloadJson: JSON.stringify(serialized),
        },
      });

      const audit = await tx.auditLogRecord.create({
        data: {
          tournamentId: record.id,
          userId: params.ownerId,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: "CREATE_TOURNAMENT",
          reason:
            params.reason ??
            `Creación de torneo "${params.tournament.name}" (${params.tournament.disciplineId} · ${params.tournament.format})`,
          newValueJson: JSON.stringify({
            disciplineId: params.tournament.disciplineId,
            format: params.tournament.format,
            seriesFormat: params.tournament.seriesFormat,
            isPublished: params.tournament.getIsPublished(),
            version: record.version,
          }),
        },
      });

      return { record, auditLogs: [audit] };
    });

    return {
      record: result.record,
      tournament: params.tournament,
      serialized,
      auditLogs: result.auditLogs,
    };
  }

  public async saveMutationWithAudit(params: {
    tournament: Tournament;
    expectedVersion: number;
    actorUserId?: string;
    actorName: string;
    actorRole: string;
    action: string;
    reason?: string;
    previousValue?: unknown;
    newValue?: unknown;
  }): Promise<PrismaTournamentWithMeta> {
    const nextVersion = params.expectedVersion + 1;
    const serialized = InMemoryTournamentRepository.serialize(params.tournament);
    serialized.version = nextVersion;

    const updated = await this.db.$transaction(async (tx) => {
      const res = await tx.tournamentRecord.updateMany({
        where: {
          id: params.tournament.id,
          version: params.expectedVersion,
        },
        data: {
          name: params.tournament.name,
          organizerName: params.tournament.organizer,
          category: params.tournament.category,
          disciplineId: params.tournament.disciplineId,
          format: params.tournament.format,
          seriesFormat: params.tournament.seriesFormat,
          state: params.tournament.getStatus(),
          isPublished: params.tournament.getIsPublished(),
          version: nextVersion,
          payloadJson: JSON.stringify(serialized),
        },
      });

      if (res.count === 0) {
        const current = await tx.tournamentRecord.findUnique({
          where: { id: params.tournament.id },
          select: { version: true },
        });
        if (!current) {
          throw new ValidationError(`No existe el torneo ${params.tournament.id}.`);
        }
        throw new ConcurrencyConflictError(
          `Conflicto de concurrencia (409): versión esperada ${params.expectedVersion}, versión actual en base de datos ${current.version}.`
        );
      }

      await tx.auditLogRecord.create({
        data: {
          tournamentId: params.tournament.id,
          userId: params.actorUserId ?? null,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: params.action,
          reason: params.reason ?? null,
          previousValueJson:
            params.previousValue !== undefined ? JSON.stringify(params.previousValue) : null,
          newValueJson:
            params.newValue !== undefined ? JSON.stringify(params.newValue) : null,
        },
      });

      const refreshed = await tx.tournamentRecord.findUniqueOrThrow({
        where: { id: params.tournament.id },
        include: {
          auditLogs: {
            orderBy: { createdAt: "desc" },
          },
        },
      });

      return refreshed;
    });

    const refreshedRaw = JSON.parse(updated.payloadJson) as SerializedTournament;
    refreshedRaw.version = updated.version;
    const hydrated = InMemoryTournamentRepository.deserialize(refreshedRaw);

    return {
      record: updated,
      tournament: hydrated,
      serialized: InMemoryTournamentRepository.serialize(hydrated),
      auditLogs: updated.auditLogs,
    };
  }

  public async deleteById(id: string): Promise<void> {
    await this.db.tournamentRecord.delete({
      where: { id },
    });
  }
}

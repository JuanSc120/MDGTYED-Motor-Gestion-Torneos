import type { AuditLogRecord, PrismaClient, TournamentRecord } from "@prisma/client";
import { Tournament } from "@/domain/entities/Tournament";
import { ConcurrencyConflictError, ValidationError } from "@/domain/errors/DomainError";
import { prisma } from "@/infrastructure/database/prisma";
import type { SessionPayload } from "@/infrastructure/auth/session";
import {
  EffectiveTournamentRole,
  TournamentPermissions,
  getEffectiveTournamentRole,
  getTournamentPermissions,
} from "@/infrastructure/auth/permissions";
import {
  InMemoryTournamentRepository,
  SerializedTournament,
} from "./InMemoryTournamentRepository";

export interface TournamentStaffDTO {
  id: string;
  userId: string;
  role: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface PrismaTournamentWithMeta {
  record: TournamentRecord;
  tournament: Tournament;
  serialized: SerializedTournament;
  auditLogs: AuditLogRecord[];
  staff: TournamentStaffDTO[];
}

export type SerializedTournamentSummary = SerializedTournament & {
  ownerId: string;
  updatedAt: string;
  isOwner: boolean;
  effectiveRole: EffectiveTournamentRole;
  permissions: TournamentPermissions;
};

type StaffIncludeRow = {
  id: string;
  userId: string;
  role: string;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
  };
};

function mapStaffRows(rows: StaffIncludeRow[]): TournamentStaffDTO[] {
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    role: row.role,
    name: row.user.name,
    email: row.user.email,
    createdAt: row.createdAt.toISOString(),
  }));
}

export class PrismaTournamentRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  public async listSerialized(
    session?: SessionPayload | null
  ): Promise<SerializedTournamentSummary[]> {
    const where = !session
      ? { isPublished: true }
      : session.role === "ADMIN"
        ? undefined
        : {
            OR: [
              { isPublished: true },
              { ownerId: session.userId },
              {
                staff: {
                  some: {
                    userId: session.userId,
                    role: "SCOREKEEPER",
                  },
                },
              },
            ],
          };

    const records = await this.db.tournamentRecord.findMany({
      where,
      include: {
        staff: {
          select: {
            userId: true,
            role: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return records.map((rec) => {
      const parsed = JSON.parse(rec.payloadJson) as SerializedTournament;
      const effectiveRole = getEffectiveTournamentRole(
        session ?? null,
        { ownerId: rec.ownerId },
        rec.staff
      );
      const permissions = getTournamentPermissions(effectiveRole, session ?? null);
      return {
        ...parsed,
        version: rec.version,
        state: rec.state as SerializedTournament["state"],
        isPublished: rec.isPublished,
        ownerId: rec.ownerId,
        updatedAt: rec.updatedAt.toISOString(),
        isOwner: Boolean(session && rec.ownerId === session.userId),
        effectiveRole,
        permissions,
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
        staff: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy: { createdAt: "asc" },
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
      staff: mapStaffRows(record.staff),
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
      staff: [],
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
          staff: {
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
            orderBy: { createdAt: "asc" },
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
      staff: mapStaffRows(updated.staff),
    };
  }

  public async addStaffMember(params: {
    tournamentId: string;
    targetUserId: string;
    role?: string;
    actorUserId: string;
    actorName: string;
    actorRole: string;
  }): Promise<TournamentStaffDTO> {
    const role = params.role ?? "SCOREKEEPER";
    const row = await this.db.$transaction(async (tx) => {
      const created = await tx.tournamentStaff.create({
        data: {
          tournamentId: params.tournamentId,
          userId: params.targetUserId,
          role,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      await tx.auditLogRecord.create({
        data: {
          tournamentId: params.tournamentId,
          userId: params.actorUserId,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: "ADD_STAFF",
          reason: `Asignó a ${created.user.email} como ${role}`,
          newValueJson: JSON.stringify({
            userId: created.userId,
            email: created.user.email,
            role,
          }),
        },
      });

      return created;
    });

    return {
      id: row.id,
      userId: row.userId,
      role: row.role,
      name: row.user.name,
      email: row.user.email,
      createdAt: row.createdAt.toISOString(),
    };
  }

  public async removeStaffMember(params: {
    tournamentId: string;
    targetUserId: string;
    actorUserId: string;
    actorName: string;
    actorRole: string;
  }): Promise<void> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.tournamentStaff.findUnique({
        where: {
          tournamentId_userId: {
            tournamentId: params.tournamentId,
            userId: params.targetUserId,
          },
        },
        include: {
          user: {
            select: { email: true },
          },
        },
      });

      if (!existing) {
        throw new ValidationError("El usuario indicado no pertenece al staff de este torneo.");
      }

      await tx.tournamentStaff.delete({
        where: { id: existing.id },
      });

      await tx.auditLogRecord.create({
        data: {
          tournamentId: params.tournamentId,
          userId: params.actorUserId,
          actorName: params.actorName,
          actorRole: params.actorRole,
          action: "REMOVE_STAFF",
          reason: `Revocó el acceso de planillero a ${existing.user.email}`,
          previousValueJson: JSON.stringify({
            userId: existing.userId,
            email: existing.user.email,
            role: existing.role,
          }),
        },
      });
    });
  }

  public async deleteById(id: string): Promise<void> {
    await this.db.tournamentRecord.delete({
      where: { id },
    });
  }
}

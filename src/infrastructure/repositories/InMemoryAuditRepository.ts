export interface AuditLogEntry {
  readonly id: string;
  readonly tournamentId: string;
  readonly entityType:
    | "TOURNAMENT"
    | "MATCH"
    | "PARTICIPANT"
    | "RULES"
    | "CORRECTION"
    | "AUTH"
    | "USER";
  readonly entityId: string;
  readonly action: string;
  readonly actor: string;
  readonly role: string;
  readonly reason: string;
  readonly previousValue?: unknown;
  readonly newValue?: unknown;
  readonly timestamp: string;
}

export interface IAuditRepository {
  append(entry: AuditLogEntry): void;
  findByTournament(tournamentId: string): readonly AuditLogEntry[];
  findAll(): readonly AuditLogEntry[];
}

export class InMemoryAuditRepository implements IAuditRepository {
  private readonly entries: AuditLogEntry[] = [];

  public append(entry: AuditLogEntry): void {
    const frozenEntry: AuditLogEntry = Object.freeze({ ...entry });
    this.entries.push(frozenEntry);
  }

  public findByTournament(tournamentId: string): readonly AuditLogEntry[] {
    return this.entries
      .filter((e) => e.tournamentId === tournamentId)
      .map((e) => ({ ...e }));
  }

  public findAll(): readonly AuditLogEntry[] {
    return this.entries.map((e) => ({ ...e }));
  }
}

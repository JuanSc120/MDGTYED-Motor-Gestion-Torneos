import { Tournament } from "@/domain/entities/Tournament";
import {
  InMemoryTournamentRepository,
  SerializedTournament,
} from "./InMemoryTournamentRepository";
import { AuditLogEntry, InMemoryAuditRepository } from "./InMemoryAuditRepository";

export { LocalStorageAuthRepository } from "./LocalStorageAuthRepository";

const TOURNAMENTS_STORAGE_KEY = "mdgtyed_tournaments_v4";
const AUDIT_STORAGE_KEY = "mdgtyed_audit_v4";

function hasBrowserStorage(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.localStorage !== "undefined"
  );
}

export class LocalStorageTournamentRepository extends InMemoryTournamentRepository {
  private readonly storageKey: string;

  constructor(storageKey = TOURNAMENTS_STORAGE_KEY) {
    super();
    this.storageKey = storageKey;
    this.hydrateFromStorage();
  }

  public override save(tournament: Tournament): void {
    super.save(tournament);
    this.persistToStorage();
  }

  public override delete(id: string): void {
    super.delete(id);
    this.persistToStorage();
  }

  public override importSnapshot(json: string): void {
    super.importSnapshot(json);
    this.persistToStorage();
  }

  private hydrateFromStorage(): void {
    if (!hasBrowserStorage()) return;
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SerializedTournament[];
      if (!Array.isArray(parsed)) return;
      this.store.clear();
      for (const item of parsed) {
        this.store.set(item.id, item);
      }
    } catch {
      // Si el almacenamiento local está corrupto, se conserva fallback en memoria limpio
    }
  }

  private persistToStorage(): void {
    if (!hasBrowserStorage()) return;
    try {
      window.localStorage.setItem(this.storageKey, this.exportSnapshot());
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }
}

export class LocalStorageAuditRepository extends InMemoryAuditRepository {
  private readonly storageKey: string;

  constructor(storageKey = AUDIT_STORAGE_KEY) {
    super();
    this.storageKey = storageKey;
    this.hydrateFromStorage();
  }

  public override append(entry: AuditLogEntry): void {
    super.append(entry);
    this.persistToStorage();
  }

  private hydrateFromStorage(): void {
    if (!hasBrowserStorage()) return;
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as AuditLogEntry[];
      if (!Array.isArray(parsed)) return;
      for (const entry of parsed) {
        super.append(entry);
      }
    } catch {
      // Fallback limpio
    }
  }

  private persistToStorage(): void {
    if (!hasBrowserStorage()) return;
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.findAll()));
    } catch {
      // Ignorar errores de cuota
    }
  }
}

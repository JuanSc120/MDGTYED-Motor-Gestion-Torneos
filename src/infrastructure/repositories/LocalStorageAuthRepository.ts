import { AuthSession, User, isSessionExpired } from "@/domain/auth";
import { InMemoryAuthRepository } from "./InMemoryAuthRepository";

export const USERS_STORAGE_KEY = "mdgtyed_users_v1";
export const SESSION_STORAGE_KEY = "mdgtyed_session_v1";

function hasBrowserStorage(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.localStorage !== "undefined"
  );
}

export class LocalStorageAuthRepository extends InMemoryAuthRepository {
  private readonly usersStorageKey: string;
  private readonly sessionStorageKey: string;

  constructor(
    usersStorageKey = USERS_STORAGE_KEY,
    sessionStorageKey = SESSION_STORAGE_KEY
  ) {
    super();
    this.usersStorageKey = usersStorageKey;
    this.sessionStorageKey = sessionStorageKey;
    this.hydrateFromStorage();
  }

  public override saveUser(user: User): void {
    super.saveUser(user);
    this.persistUsers();
  }

  public override importUsersSnapshot(json: string): void {
    super.importUsersSnapshot(json);
    this.persistUsers();
  }

  public override saveSession(session: AuthSession): void {
    super.saveSession(session);
    this.persistSession(session);
  }

  public override setActiveSession(session: AuthSession | null): void {
    super.setActiveSession(session);
    this.persistSession(session);
  }

  public override deleteSession(token: string): void {
    const wasActive = this.activeToken === token;
    super.deleteSession(token);
    if (wasActive) {
      this.persistSession(null);
    }
  }

  public override deleteSessionsByUser(userId: string): void {
    const active = this.getActiveSession();
    super.deleteSessionsByUser(userId);
    if (active && active.userId === userId) {
      this.persistSession(null);
    }
  }

  private hydrateFromStorage(): void {
    if (!hasBrowserStorage()) return;
    try {
      const rawUsers = window.localStorage.getItem(this.usersStorageKey);
      if (rawUsers) {
        const parsed = JSON.parse(rawUsers) as User[];
        if (Array.isArray(parsed)) {
          this.users.clear();
          for (const item of parsed) {
            super.saveUser(item);
          }
        }
      }
    } catch {
      // Fallback limpio en memoria
    }

    try {
      const rawSession = window.localStorage.getItem(this.sessionStorageKey);
      if (rawSession) {
        const parsedSession = JSON.parse(rawSession) as AuthSession | null;
        if (parsedSession && parsedSession.token && !isSessionExpired(parsedSession)) {
          super.saveSession(parsedSession);
        } else {
          window.localStorage.removeItem(this.sessionStorageKey);
        }
      }
    } catch {
      // Fallback limpio
    }
  }

  private persistUsers(): void {
    if (!hasBrowserStorage()) return;
    try {
      window.localStorage.setItem(this.usersStorageKey, this.exportUsersSnapshot());
    } catch {
      // Ignorar errores de cuota
    }
  }

  private persistSession(session: AuthSession | null): void {
    if (!hasBrowserStorage()) return;
    try {
      if (!session) {
        window.localStorage.removeItem(this.sessionStorageKey);
      } else {
        window.localStorage.setItem(this.sessionStorageKey, JSON.stringify(session));
      }
    } catch {
      // Ignorar errores de cuota
    }
  }
}

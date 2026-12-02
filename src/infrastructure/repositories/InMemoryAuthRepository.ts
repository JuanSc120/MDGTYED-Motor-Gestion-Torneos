import {
  AuthSession,
  IAuthRepository,
  TwoFactorChallenge,
  User,
  normalizeEmail,
} from "@/domain/auth";

export class InMemoryAuthRepository implements IAuthRepository {
  protected readonly users = new Map<string, User>();
  protected readonly sessions = new Map<string, AuthSession>();
  protected readonly challenges = new Map<string, TwoFactorChallenge>();
  protected activeToken: string | null = null;

  public saveUser(user: User): void {
    this.users.set(user.id, {
      ...user,
      email: normalizeEmail(user.email),
      backupCodes: [...user.backupCodes],
    });
  }

  public findUserById(id: string): User | undefined {
    const found = this.users.get(id);
    return found ? this.cloneUser(found) : undefined;
  }

  public findUserByEmail(email: string): User | undefined {
    const normalized = normalizeEmail(email);
    for (const user of this.users.values()) {
      if (normalizeEmail(user.email) === normalized) {
        return this.cloneUser(user);
      }
    }
    return undefined;
  }

  public findAllUsers(): User[] {
    return Array.from(this.users.values()).map((u) => this.cloneUser(u));
  }

  public exportUsersSnapshot(): string {
    return JSON.stringify(this.findAllUsers());
  }

  public importUsersSnapshot(json: string): void {
    const parsed = JSON.parse(json) as User[];
    if (!Array.isArray(parsed)) return;
    this.users.clear();
    for (const u of parsed) {
      this.saveUser(u);
    }
  }

  public saveSession(session: AuthSession): void {
    const copy = { ...session };
    this.sessions.set(copy.token, copy);
    this.activeToken = copy.token;
  }

  public findSessionByToken(token: string): AuthSession | undefined {
    const found = this.sessions.get(token);
    return found ? { ...found } : undefined;
  }

  public getActiveSession(): AuthSession | undefined {
    if (!this.activeToken) return undefined;
    const found = this.sessions.get(this.activeToken);
    return found ? { ...found } : undefined;
  }

  public setActiveSession(session: AuthSession | null): void {
    if (!session) {
      if (this.activeToken) {
        this.sessions.delete(this.activeToken);
      }
      this.activeToken = null;
      return;
    }
    this.saveSession(session);
  }

  public deleteSession(token: string): void {
    this.sessions.delete(token);
    if (this.activeToken === token) {
      this.activeToken = null;
    }
  }

  public deleteSessionsByUser(userId: string): void {
    for (const [token, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(token);
        if (this.activeToken === token) {
          this.activeToken = null;
        }
      }
    }
  }

  public saveChallenge(challenge: TwoFactorChallenge): void {
    this.challenges.set(challenge.challengeId, { ...challenge });
  }

  public findChallengeById(challengeId: string): TwoFactorChallenge | undefined {
    const found = this.challenges.get(challengeId);
    return found ? { ...found } : undefined;
  }

  public deleteChallenge(challengeId: string): void {
    this.challenges.delete(challengeId);
  }

  private cloneUser(user: User): User {
    return {
      ...user,
      backupCodes: [...user.backupCodes],
    };
  }
}

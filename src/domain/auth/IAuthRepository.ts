import type { AuthSession } from "./AuthSession";
import type { TwoFactorChallenge } from "./TwoFactorChallenge";
import type { User } from "./User";

export interface IAuthRepository {
  saveUser(user: User): void;
  findUserById(id: string): User | undefined;
  findUserByEmail(email: string): User | undefined;
  findAllUsers(): User[];
  exportUsersSnapshot(): string;
  importUsersSnapshot(json: string): void;

  saveSession(session: AuthSession): void;
  findSessionByToken(token: string): AuthSession | undefined;
  getActiveSession(): AuthSession | undefined;
  setActiveSession(session: AuthSession | null): void;
  deleteSession(token: string): void;
  deleteSessionsByUser(userId: string): void;

  saveChallenge(challenge: TwoFactorChallenge): void;
  findChallengeById(challengeId: string): TwoFactorChallenge | undefined;
  deleteChallenge(challengeId: string): void;
}

export interface TwoFactorChallenge {
  challengeId: string;
  userId: string;
  code: string;
  expiresAt: string;
  attempts: number;
  maxAttempts: number;
  createdAt?: string;
}

export function isChallengeExpired(
  challenge: TwoFactorChallenge,
  nowMs = Date.now()
): boolean {
  const expiresMs = new Date(challenge.expiresAt).getTime();
  return !Number.isFinite(expiresMs) || nowMs >= expiresMs;
}

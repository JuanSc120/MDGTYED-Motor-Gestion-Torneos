import type { UserRole } from "@/domain/entities/types";

export type UserStatus = "ACTIVE" | "SUSPENDED";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  twoFactorSecret: string;
  backupCodes: string[];
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  backupCodesCount: number;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    twoFactorEnabled: user.twoFactorEnabled,
    backupCodesCount: user.backupCodes.length,
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

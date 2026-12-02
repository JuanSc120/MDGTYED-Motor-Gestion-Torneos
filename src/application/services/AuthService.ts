import { AuditLogService } from "@/application/services/AuditLogService";
import {
  AuthSession,
  IAuthRepository,
  SafeUser,
  TwoFactorChallenge,
  User,
  generateBackupCodes,
  generateBase32Secret,
  generateOtpCode,
  generateSessionToken,
  hashPassword,
  isChallengeExpired,
  isSessionExpired,
  maskEmail,
  normalizeEmail,
  toSafeUser,
  verifyPassword,
} from "@/domain/auth";
import { UserRole } from "@/domain/entities/types";
import {
  AuthenticationError,
  AuthorizationError,
  InvalidTwoFactorCodeError,
  TwoFactorRequiredError,
  ValidationError,
} from "@/domain/errors/DomainError";

const SYSTEM_AUTH_SCOPE = "SYSTEM_AUTH";
const OTP_TTL_MS = 90_000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 3;

export type LoginStepOneResult =
  | {
      status: "2FA_REQUIRED";
      challengeId: string;
      maskedEmail: string;
      expiresAt: string;
      demoOtpCode: string;
      role: UserRole;
      userName: string;
    }
  | {
      status: "AUTHENTICATED";
      session: AuthSession;
      user: SafeUser;
    };

export interface VerifyTwoFactorResult {
  status: "AUTHENTICATED";
  session: AuthSession;
  user: SafeUser;
  usedBackupCode: boolean;
}

export interface ResendTwoFactorResult {
  challengeId: string;
  maskedEmail: string;
  expiresAt: string;
  demoOtpCode: string;
}

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  enableTwoFactor?: boolean;
}

export interface CreateUserByAdminInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  twoFactorEnabled?: boolean;
}

export class AuthService {
  constructor(
    private readonly authRepo: IAuthRepository,
    private readonly auditService: AuditLogService
  ) {}

  public async loginStepOne(
    email: string,
    password: string
  ): Promise<LoginStepOneResult> {
    const normalized = normalizeEmail(email);
    const user = this.authRepo.findUserByEmail(normalized);

    if (!user) {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: normalized || "unknown",
        action: "AUTH_LOGIN_FAILED",
        actor: normalized || "Desconocido",
        role: "SPECTATOR",
        reason: "Intento de inicio de sesión con correo no registrado.",
      });
      throw new AuthenticationError("Correo o contraseña incorrectos.");
    }

    const passwordMatches = await verifyPassword(password, user.passwordHash);
    if (!passwordMatches) {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: user.id,
        action: "AUTH_LOGIN_FAILED",
        actor: user.name,
        role: user.role,
        reason: "Contraseña incorrecta en inicio de sesión.",
      });
      throw new AuthenticationError("Correo o contraseña incorrectos.");
    }

    if (user.status !== "ACTIVE") {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: user.id,
        action: "AUTH_LOGIN_FAILED",
        actor: user.name,
        role: user.role,
        reason: "Intento de acceso con cuenta suspendida.",
      });
      throw new AuthenticationError(
        "Esta cuenta se encuentra suspendida. Contacta al Organizador / Administrador."
      );
    }

    if (user.twoFactorEnabled) {
      const challenge: TwoFactorChallenge = {
        challengeId: `chl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        userId: user.id,
        code: generateOtpCode(6),
        expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
        attempts: 0,
        maxAttempts: MAX_OTP_ATTEMPTS,
        createdAt: new Date().toISOString(),
      };
      this.authRepo.saveChallenge(challenge);

      return {
        status: "2FA_REQUIRED",
        challengeId: challenge.challengeId,
        maskedEmail: maskEmail(user.email),
        expiresAt: challenge.expiresAt,
        demoOtpCode: challenge.code,
        role: user.role,
        userName: user.name,
      };
    }

    const nowIso = new Date().toISOString();
    user.lastLoginAt = nowIso;
    this.authRepo.saveUser(user);

    const session = this.buildSession(user, false);
    this.authRepo.saveSession(session);

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "AUTH",
      entityId: user.id,
      action: "AUTH_LOGIN_SUCCESS",
      actor: user.name,
      role: user.role,
      reason: "Inicio de sesión directo exitoso (2FA no habilitado).",
      newValue: { role: user.role, twoFactorVerified: false },
    });

    return {
      status: "AUTHENTICATED",
      session,
      user: toSafeUser(user),
    };
  }

  public async verifyTwoFactor(
    challengeId: string,
    code: string
  ): Promise<VerifyTwoFactorResult> {
    const challenge = this.authRepo.findChallengeById(challengeId);
    if (!challenge) {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: challengeId || "unknown",
        action: "AUTH_2FA_FAILED",
        actor: "Desconocido",
        role: "SPECTATOR",
        reason: "Reto 2FA inexistente o ya consumido.",
      });
      throw new InvalidTwoFactorCodeError(
        "El reto de verificación 2FA no existe o ya expiró."
      );
    }

    const user = this.authRepo.findUserById(challenge.userId);
    if (!user || user.status !== "ACTIVE") {
      this.authRepo.deleteChallenge(challengeId);
      throw new AuthenticationError("La cuenta asociada no está activa.");
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: user.id,
        action: "AUTH_2FA_FAILED",
        actor: user.name,
        role: user.role,
        reason: "Reto 2FA bloqueado tras alcanzar el máximo de intentos fallidos.",
      });
      throw new InvalidTwoFactorCodeError(
        "Reto 2FA bloqueado tras 3 intentos fallidos. Inicia sesión nuevamente.",
        0
      );
    }

    if (isChallengeExpired(challenge)) {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: user.id,
        action: "AUTH_2FA_FAILED",
        actor: user.name,
        role: user.role,
        reason: "Código OTP 2FA expirado (90s).",
      });
      throw new InvalidTwoFactorCodeError(
        "El código OTP expiró. Solicita un nuevo código.",
        Math.max(0, challenge.maxAttempts - challenge.attempts)
      );
    }

    const normalizedInput = code.trim().toUpperCase().replace(/\s+/g, "");
    const otpMatches = normalizedInput === challenge.code;
    const backupIndex = otpMatches
      ? -1
      : user.backupCodes.findIndex(
          (bc) => bc.trim().toUpperCase() === normalizedInput
        );
    const usedBackupCode = backupIndex >= 0;

    if (!otpMatches && !usedBackupCode) {
      const nextAttempts = challenge.attempts + 1;
      const remaining = Math.max(0, challenge.maxAttempts - nextAttempts);
      this.authRepo.saveChallenge({
        ...challenge,
        attempts: nextAttempts,
      });

      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "AUTH",
        entityId: user.id,
        action: "AUTH_2FA_FAILED",
        actor: user.name,
        role: user.role,
        reason:
          remaining === 0
            ? "Código OTP inválido (3/3 intentos fallidos — reto bloqueado)."
            : `Código OTP inválido (intento ${nextAttempts} de ${challenge.maxAttempts}).`,
      });

      throw new InvalidTwoFactorCodeError(
        remaining === 0
          ? "Código inválido. Reto bloqueado tras 3 intentos fallidos."
          : `Código 2FA inválido. Te quedan ${remaining} intento(s).`,
        remaining
      );
    }

    if (usedBackupCode) {
      user.backupCodes.splice(backupIndex, 1);
    }

    user.lastLoginAt = new Date().toISOString();
    this.authRepo.saveUser(user);
    this.authRepo.deleteChallenge(challengeId);

    const session = this.buildSession(user, true);
    this.authRepo.saveSession(session);

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "AUTH",
      entityId: user.id,
      action: "AUTH_2FA_VERIFIED",
      actor: user.name,
      role: user.role,
      reason: usedBackupCode
        ? "Verificación 2FA completada con código de respaldo de un solo uso."
        : "Verificación 2FA completada con código OTP de 6 dígitos.",
      newValue: { usedBackupCode, twoFactorVerified: true },
    });

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "AUTH",
      entityId: user.id,
      action: "AUTH_LOGIN_SUCCESS",
      actor: user.name,
      role: user.role,
      reason: "Sesión autenticada emitida tras verificación 2FA.",
      newValue: { role: user.role, twoFactorVerified: true },
    });

    return {
      status: "AUTHENTICATED",
      session,
      user: toSafeUser(user),
      usedBackupCode,
    };
  }

  public resendTwoFactorCode(challengeId: string): ResendTwoFactorResult {
    const existing = this.authRepo.findChallengeById(challengeId);
    if (!existing) {
      throw new InvalidTwoFactorCodeError(
        "No hay un reto de doble factor activo para reenviar."
      );
    }
    const user = this.authRepo.findUserById(existing.userId);
    if (!user || user.status !== "ACTIVE") {
      throw new AuthenticationError("La cuenta asociada no está activa.");
    }
    if (existing.attempts >= existing.maxAttempts) {
      throw new InvalidTwoFactorCodeError(
        "El reto fue bloqueado por intentos fallidos. Inicia sesión de nuevo.",
        0
      );
    }

    const updated: TwoFactorChallenge = {
      ...existing,
      code: generateOtpCode(6),
      expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      attempts: 0,
    };
    this.authRepo.saveChallenge(updated);

    return {
      challengeId: updated.challengeId,
      maskedEmail: maskEmail(user.email),
      expiresAt: updated.expiresAt,
      demoOtpCode: updated.code,
    };
  }

  public logout(token?: string): void {
    const session = token
      ? this.authRepo.findSessionByToken(token)
      : this.authRepo.getActiveSession();
    if (!session) return;

    const user = this.authRepo.findUserById(session.userId);
    this.authRepo.deleteSession(session.token);

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "AUTH",
      entityId: session.userId,
      action: "AUTH_LOGOUT",
      actor: user?.name ?? session.userName ?? session.userId,
      role: session.role,
      reason: "Cierre de sesión explícito.",
    });
  }

  public getActiveSession(): { session: AuthSession; user: SafeUser } | null {
    const session = this.authRepo.getActiveSession();
    if (!session) return null;

    if (isSessionExpired(session)) {
      this.authRepo.deleteSession(session.token);
      return null;
    }

    const user = this.authRepo.findUserById(session.userId);
    if (!user || user.status !== "ACTIVE") {
      this.authRepo.deleteSession(session.token);
      return null;
    }

    if (user.twoFactorEnabled && !session.twoFactorVerified) {
      this.authRepo.deleteSession(session.token);
      return null;
    }

    return {
      session: {
        ...session,
        role: user.role,
        userName: user.name,
        userEmail: user.email,
      },
      user: toSafeUser(user),
    };
  }

  public validateSession(
    token: string,
    options?: { requireTwoFactor?: boolean }
  ): { session: AuthSession; user: SafeUser } {
    if (!token.trim()) {
      throw new AuthenticationError("Token de sesión ausente.");
    }
    const session = this.authRepo.findSessionByToken(token);
    if (!session || isSessionExpired(session)) {
      if (session) this.authRepo.deleteSession(session.token);
      throw new AuthenticationError("Sesión inválida o expirada.");
    }
    const user = this.authRepo.findUserById(session.userId);
    if (!user || user.status !== "ACTIVE") {
      this.authRepo.deleteSession(session.token);
      throw new AuthenticationError("Usuario inexistente o cuenta suspendida.");
    }
    if ((user.twoFactorEnabled || options?.requireTwoFactor) && !session.twoFactorVerified) {
      throw new TwoFactorRequiredError(
        "Se requiere verificación 2FA completada para ejecutar esta operación."
      );
    }
    return {
      session: {
        ...session,
        role: user.role,
        userName: user.name,
        userEmail: user.email,
      },
      user: toSafeUser(user),
    };
  }

  public async registerUser(
    input: RegisterUserInput
  ): Promise<{ user: SafeUser; backupCodes: string[] }> {
    const created = await this.createAccountInternal({
      name: input.name,
      email: input.email,
      password: input.password,
      role: "SPECTATOR",
      twoFactorEnabled: Boolean(input.enableTwoFactor),
    });

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "USER",
      entityId: created.id,
      action: "AUTH_USER_REGISTERED",
      actor: created.name,
      role: created.role,
      reason: "Registro público de cuenta Espectador.",
      newValue: { email: created.email, twoFactorEnabled: created.twoFactorEnabled },
    });

    return {
      user: toSafeUser(created),
      backupCodes: [...created.backupCodes],
    };
  }

  public listUsers(actorRole: UserRole): SafeUser[] {
    this.assertOrganizer(actorRole);
    return this.authRepo.findAllUsers().map(toSafeUser);
  }

  public async createUserByAdmin(
    input: CreateUserByAdminInput,
    actor: string,
    actorRole: UserRole
  ): Promise<{ user: SafeUser; backupCodes: string[] }> {
    this.assertOrganizer(actorRole);
    const created = await this.createAccountInternal({
      name: input.name,
      email: input.email,
      password: input.password,
      role: input.role,
      twoFactorEnabled: input.twoFactorEnabled ?? input.role !== "SPECTATOR",
    });

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "USER",
      entityId: created.id,
      action: "ADMIN_USER_CREATED",
      actor,
      role: actorRole,
      reason: `Creación administrativa de usuario ${created.email} con rol ${created.role}.`,
      newValue: {
        id: created.id,
        email: created.email,
        role: created.role,
        twoFactorEnabled: created.twoFactorEnabled,
      },
    });

    return {
      user: toSafeUser(created),
      backupCodes: [...created.backupCodes],
    };
  }

  public updateUserRoleAnd2FA(
    targetUserId: string,
    updates: { role?: UserRole; twoFactorEnabled?: boolean },
    actor: string,
    actorRole: UserRole,
    actorUserId?: string
  ): SafeUser {
    this.assertOrganizer(actorRole);
    const target = this.authRepo.findUserById(targetUserId);
    if (!target) {
      throw new ValidationError(`No existe el usuario ${targetUserId}.`);
    }

    if (actorUserId && target.id === actorUserId) {
      if (updates.role && updates.role !== "ORGANIZER") {
        throw new ValidationError(
          "No puedes degradar tu propio rol de Organizador mientras estás conectado."
        );
      }
      if (updates.twoFactorEnabled === false) {
        throw new ValidationError(
          "No puedes desactivar la verificación 2FA obligatoria de tu propia cuenta."
        );
      }
    }

    const prevRole = target.role;
    const prev2FA = target.twoFactorEnabled;

    if (updates.role && updates.role !== target.role) {
      target.role = updates.role;
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "USER",
        entityId: target.id,
        action: "ADMIN_ROLE_CHANGED",
        actor,
        role: actorRole,
        reason: `Cambio de rol para ${target.email}: ${prevRole} → ${updates.role}.`,
        previousValue: prevRole,
        newValue: updates.role,
      });
      this.authRepo.deleteSessionsByUser(target.id);
    }

    if (
      updates.twoFactorEnabled !== undefined &&
      updates.twoFactorEnabled !== target.twoFactorEnabled
    ) {
      target.twoFactorEnabled = updates.twoFactorEnabled;
      if (target.twoFactorEnabled) {
        if (!target.twoFactorSecret) {
          target.twoFactorSecret = generateBase32Secret();
        }
        if (target.backupCodes.length === 0) {
          target.backupCodes = generateBackupCodes(6);
        }
      }
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "USER",
        entityId: target.id,
        action: "ADMIN_2FA_TOGGLED",
        actor,
        role: actorRole,
        reason: `${target.twoFactorEnabled ? "Activación" : "Desactivación"} de 2FA para ${target.email}.`,
        previousValue: prev2FA,
        newValue: target.twoFactorEnabled,
      });
    }

    this.authRepo.saveUser(target);
    return toSafeUser(target);
  }

  public toggleUserStatus(
    targetUserId: string,
    actor: string,
    actorRole: UserRole,
    actorUserId?: string
  ): SafeUser {
    this.assertOrganizer(actorRole);
    const target = this.authRepo.findUserById(targetUserId);
    if (!target) {
      throw new ValidationError(`No existe el usuario ${targetUserId}.`);
    }
    if (actorUserId && target.id === actorUserId) {
      throw new ValidationError("No puedes suspender tu propia cuenta activa.");
    }

    const prevStatus = target.status;
    target.status = target.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    this.authRepo.saveUser(target);

    if (target.status === "SUSPENDED") {
      this.authRepo.deleteSessionsByUser(target.id);
    }

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "USER",
      entityId: target.id,
      action: "ADMIN_USER_STATUS_CHANGED",
      actor,
      role: actorRole,
      reason: `${target.status === "SUSPENDED" ? "Suspensión" : "Reactivación"} de cuenta ${target.email}.`,
      previousValue: prevStatus,
      newValue: target.status,
    });

    return toSafeUser(target);
  }

  public toggleOwnTwoFactor(userId: string, enabled: boolean): SafeUser {
    const user = this.authRepo.findUserById(userId);
    if (!user) {
      throw new ValidationError("Usuario no encontrado.");
    }
    if (user.role === "ORGANIZER" && !enabled) {
      throw new ValidationError(
        "El rol Organizador / Admin requiere autenticación 2FA obligatoria."
      );
    }
    const prev = user.twoFactorEnabled;
    user.twoFactorEnabled = enabled;
    if (enabled && user.backupCodes.length === 0) {
      user.backupCodes = generateBackupCodes(6);
    }
    this.authRepo.saveUser(user);

    if (prev !== enabled) {
      this.auditService.record({
        tournamentId: SYSTEM_AUTH_SCOPE,
        entityType: "USER",
        entityId: user.id,
        action: "ADMIN_2FA_TOGGLED",
        actor: user.name,
        role: user.role,
        reason: `El usuario ${enabled ? "activó" : "desactivó"} 2FA en su propia cuenta.`,
        previousValue: prev,
        newValue: enabled,
      });
    }

    return toSafeUser(user);
  }

  public getBackupCodes(
    targetUserId: string,
    actorRole: UserRole,
    actorUserId?: string
  ): string[] {
    if (actorRole !== "ORGANIZER" && actorUserId !== targetUserId) {
      throw new AuthorizationError(
        "No tienes permiso para consultar los códigos de respaldo de otra cuenta."
      );
    }
    const target = this.authRepo.findUserById(targetUserId);
    if (!target) {
      throw new ValidationError(`No existe el usuario ${targetUserId}.`);
    }
    return [...target.backupCodes];
  }

  public regenerateBackupCodes(
    targetUserId: string,
    actor: string,
    actorRole: UserRole,
    actorUserId?: string
  ): string[] {
    if (actorRole !== "ORGANIZER" && actorUserId !== targetUserId) {
      throw new AuthorizationError(
        "No tienes permiso para regenerar códigos de respaldo de otra cuenta."
      );
    }
    const target = this.authRepo.findUserById(targetUserId);
    if (!target) {
      throw new ValidationError(`No existe el usuario ${targetUserId}.`);
    }
    target.backupCodes = generateBackupCodes(6);
    this.authRepo.saveUser(target);

    this.auditService.record({
      tournamentId: SYSTEM_AUTH_SCOPE,
      entityType: "USER",
      entityId: target.id,
      action: "ADMIN_BACKUP_CODES_REGENERATED",
      actor,
      role: actorRole,
      reason: `Regeneración de códigos de respaldo 2FA para ${target.email}.`,
    });

    return [...target.backupCodes];
  }

  private async createAccountInternal(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    twoFactorEnabled: boolean;
  }): Promise<User> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    const password = input.password;

    if (name.length < 2) {
      throw new ValidationError("El nombre debe tener al menos 2 caracteres.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError("Ingresa un correo electrónico válido.");
    }
    if (password.length < 8) {
      throw new ValidationError(
        "La contraseña debe tener al menos 8 caracteres."
      );
    }
    if (this.authRepo.findUserByEmail(email)) {
      throw new ValidationError(`Ya existe una cuenta registrada con ${email}.`);
    }

    const passwordHash = await hashPassword(password);
    const user: User = {
      id: `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      passwordHash,
      role: input.role,
      twoFactorEnabled: input.twoFactorEnabled,
      twoFactorSecret: generateBase32Secret(16),
      backupCodes: generateBackupCodes(6),
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };

    this.authRepo.saveUser(user);
    return user;
  }

  private buildSession(user: User, twoFactorVerified: boolean): AuthSession {
    return {
      token: generateSessionToken(),
      userId: user.id,
      role: user.role,
      twoFactorVerified,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
      userName: user.name,
      userEmail: user.email,
    };
  }

  private assertOrganizer(role: UserRole): void {
    if (role !== "ORGANIZER") {
      throw new AuthorizationError(
        "Acceso restringido: esta operación requiere rol de Organizador / Administrador."
      );
    }
  }
}

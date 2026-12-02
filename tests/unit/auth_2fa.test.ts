import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as engineGet, POST as enginePost } from "@/app/api/engine/route";
import {
  hashPasswordSync,
  sha256HexSync,
} from "@/domain/auth/crypto";
import {
  AuthenticationError,
  AuthorizationError,
  InvalidTwoFactorCodeError,
  TwoFactorRequiredError,
  ValidationError,
} from "@/domain/errors/DomainError";
import { buildContainer } from "@/infrastructure/MdgtyedContainer";
import {
  LocalStorageAuthRepository,
  SESSION_STORAGE_KEY,
  USERS_STORAGE_KEY,
} from "@/infrastructure/repositories/LocalStorageAuthRepository";
import { SeedDataInitializer } from "@/infrastructure/SeedDataInitializer";

function createAuthTestContainer() {
  return buildContainer({ useLocalStorage: false, seed: true });
}

describe("Autenticación RBAC, Doble Factor (2FA) y Auditoría de Seguridad", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("SHA-256 puro coincide bit a bit con node:crypto y las 3 cuentas semilla quedan hasheadas", () => {
    const expectedAbc = createHash("sha256").update("abc").digest("hex");
    expect(sha256HexSync("abc")).toBe(expectedAbc);

    const container = createAuthTestContainer();
    const admin = container.authRepo.findUserByEmail("admin@mdgtyed.com");
    const referee = container.authRepo.findUserByEmail("arbitro@mdgtyed.com");
    const spectator = container.authRepo.findUserByEmail("espectador@mdgtyed.com");

    expect(admin).toBeDefined();
    expect(admin!.role).toBe("ORGANIZER");
    expect(admin!.twoFactorEnabled).toBe(true);
    expect(admin!.passwordHash).toBe(hashPasswordSync("Admin2026!"));
    expect(admin!.passwordHash).not.toBe("Admin2026!");
    expect(admin!.passwordHash).toMatch(/^[a-f0-9]{64}$/);

    expect(referee).toBeDefined();
    expect(referee!.role).toBe("REFEREE");
    expect(referee!.twoFactorEnabled).toBe(true);
    expect(referee!.passwordHash).toBe(hashPasswordSync("Arbitro2026!"));

    expect(spectator).toBeDefined();
    expect(spectator!.role).toBe("SPECTATOR");
    expect(spectator!.twoFactorEnabled).toBe(false);
    expect(spectator!.passwordHash).toBe(hashPasswordSync("Espectador2026!"));
  });

  it("Paso 1 solicita 2FA obligatorio para ORGANIZER y REFEREE sin emitir sesión previa", async () => {
    const container = createAuthTestContainer();

    const adminStep1 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    expect(adminStep1.status).toBe("2FA_REQUIRED");
    if (adminStep1.status === "2FA_REQUIRED") {
      expect(adminStep1.demoOtpCode).toMatch(/^\d{6}$/);
      expect(adminStep1.maskedEmail).toContain("@mdgtyed.com");
      expect(container.authService.getActiveSession()).toBeNull();
    }

    const refStep1 = await container.authService.loginStepOne(
      "arbitro@mdgtyed.com",
      "Arbitro2026!"
    );
    expect(refStep1.status).toBe("2FA_REQUIRED");
    if (refStep1.status === "2FA_REQUIRED") {
      expect(refStep1.demoOtpCode).toMatch(/^\d{6}$/);
      expect(container.authService.getActiveSession()).toBeNull();
    }

    // Espectador con 2FA desactivado inicia sesión directamente
    const specStep1 = await container.authService.loginStepOne(
      "espectador@mdgtyed.com",
      "Espectador2026!"
    );
    expect(specStep1.status).toBe("AUTHENTICATED");
    if (specStep1.status === "AUTHENTICATED") {
      expect(specStep1.session.role).toBe("SPECTATOR");
      expect(specStep1.session.twoFactorVerified).toBe(false);
    }
  });

  it("Verifica OTP de 6 dígitos, emite AuthSession con twoFactorVerified=true y actualiza lastLoginAt", async () => {
    const container = createAuthTestContainer();

    const step1 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    expect(step1.status).toBe("2FA_REQUIRED");
    if (step1.status !== "2FA_REQUIRED") return;

    const verified = await container.authService.verifyTwoFactor(
      step1.challengeId,
      step1.demoOtpCode
    );
    expect(verified.status).toBe("AUTHENTICATED");
    expect(verified.session.role).toBe("ORGANIZER");
    expect(verified.session.twoFactorVerified).toBe(true);
    expect(verified.user.lastLoginAt).not.toBeNull();
    expect(verified.usedBackupCode).toBe(false);

    const active = container.authService.getActiveSession();
    expect(active?.session.token).toBe(verified.session.token);

    // No se puede reutilizar el mismo challengeId
    await expect(
      container.authService.verifyTwoFactor(step1.challengeId, step1.demoOtpCode)
    ).rejects.toThrow(InvalidTwoFactorCodeError);
  });

  it("Rechaza contraseña incorrecta, código OTP inválido, código expirado y bloquea tras 3 intentos fallidos", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T12:00:00.000Z"));
    const container = createAuthTestContainer();

    await expect(
      container.authService.loginStepOne("admin@mdgtyed.com", "WrongPass!")
    ).rejects.toThrow(AuthenticationError);

    // Reto 1: 3 intentos fallidos -> bloqueo
    const step1 = await container.authService.loginStepOne(
      "arbitro@mdgtyed.com",
      "Arbitro2026!"
    );
    if (step1.status !== "2FA_REQUIRED") throw new Error("Expected 2FA");
    const wrongOtp = step1.demoOtpCode === "000000" ? "111111" : "000000";

    await expect(
      container.authService.verifyTwoFactor(step1.challengeId, wrongOtp)
    ).rejects.toThrow(InvalidTwoFactorCodeError);

    await expect(
      container.authService.verifyTwoFactor(step1.challengeId, wrongOtp)
    ).rejects.toThrow(InvalidTwoFactorCodeError);

    await expect(
      container.authService.verifyTwoFactor(step1.challengeId, wrongOtp)
    ).rejects.toThrow(InvalidTwoFactorCodeError);

    // 4to intento incluso con el código correcto debe rechazarse por bloqueo
    await expect(
      container.authService.verifyTwoFactor(step1.challengeId, step1.demoOtpCode)
    ).rejects.toThrow(InvalidTwoFactorCodeError);

    // Reto 2: expiración tras 91 segundos y reenvío
    const step2 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    if (step2.status !== "2FA_REQUIRED") throw new Error("Expected 2FA");

    vi.advanceTimersByTime(91_000);
    await expect(
      container.authService.verifyTwoFactor(step2.challengeId, step2.demoOtpCode)
    ).rejects.toThrow(InvalidTwoFactorCodeError);

    const resent = container.authService.resendTwoFactorCode(step2.challengeId);
    const verifiedAfterResend = await container.authService.verifyTwoFactor(
      resent.challengeId,
      resent.demoOtpCode
    );
    expect(verifiedAfterResend.session.twoFactorVerified).toBe(true);
  });

  it("Acepta código de respaldo de un solo uso y lo invalida después de usarlo", async () => {
    const container = createAuthTestContainer();
    const adminBefore = container.authRepo.findUserByEmail("admin@mdgtyed.com")!;
    const firstBackup = adminBefore.backupCodes[0]!;
    const initialCount = adminBefore.backupCodes.length;

    const step1 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    if (step1.status !== "2FA_REQUIRED") throw new Error("Expected 2FA");

    const verified = await container.authService.verifyTwoFactor(
      step1.challengeId,
      firstBackup.toLowerCase()
    );
    expect(verified.usedBackupCode).toBe(true);
    expect(verified.session.twoFactorVerified).toBe(true);
    expect(verified.user.backupCodesCount).toBe(initialCount - 1);

    // Intentar reutilizar el mismo código de respaldo falla
    const step2 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    if (step2.status !== "2FA_REQUIRED") throw new Error("Expected 2FA");

    await expect(
      container.authService.verifyTwoFactor(step2.challengeId, firstBackup)
    ).rejects.toThrow(InvalidTwoFactorCodeError);
  });

  it("Aplica RBAC estricto en administración de usuarios y registra auditoría completa", async () => {
    const container = createAuthTestContainer();

    // REFEREE y SPECTATOR bloqueados para acciones administrativas
    expect(() => container.authService.listUsers("REFEREE")).toThrow(
      AuthorizationError
    );
    expect(() => container.authService.listUsers("SPECTATOR")).toThrow(
      AuthorizationError
    );
    await expect(
      container.authService.createUserByAdmin(
        {
          name: "Intruso",
          email: "intruso@mdgtyed.com",
          password: "Password123!",
          role: "ORGANIZER",
        },
        "Árbitro",
        "REFEREE"
      )
    ).rejects.toThrow(AuthorizationError);

    // Login real de Admin y creación/gestión de usuario
    const step1 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    if (step1.status !== "2FA_REQUIRED") throw new Error("Expected 2FA");
    const adminAuth = await container.authService.verifyTwoFactor(
      step1.challengeId,
      step1.demoOtpCode
    );

    const created = await container.authService.createUserByAdmin(
      {
        name: "Sofía Árbitra",
        email: "sofia@mdgtyed.com",
        password: "Sofia2026!",
        role: "REFEREE",
        twoFactorEnabled: false,
      },
      adminAuth.user.name,
      adminAuth.session.role
    );
    expect(created.user.role).toBe("REFEREE");

    // Admin cambia rol y activa 2FA
    const updated = container.authService.updateUserRoleAnd2FA(
      created.user.id,
      { role: "ORGANIZER", twoFactorEnabled: true },
      adminAuth.user.name,
      adminAuth.session.role,
      adminAuth.user.id
    );
    expect(updated.role).toBe("ORGANIZER");
    expect(updated.twoFactorEnabled).toBe(true);

    // Admin no puede auto-degradarse, auto-quitarse 2FA ni auto-suspenderse
    expect(() =>
      container.authService.updateUserRoleAnd2FA(
        adminAuth.user.id,
        { role: "SPECTATOR" },
        adminAuth.user.name,
        adminAuth.session.role,
        adminAuth.user.id
      )
    ).toThrow(ValidationError);

    expect(() =>
      container.authService.updateUserRoleAnd2FA(
        adminAuth.user.id,
        { twoFactorEnabled: false },
        adminAuth.user.name,
        adminAuth.session.role,
        adminAuth.user.id
      )
    ).toThrow(ValidationError);

    expect(() =>
      container.authService.toggleUserStatus(
        adminAuth.user.id,
        adminAuth.user.name,
        adminAuth.session.role,
        adminAuth.user.id
      )
    ).toThrow(ValidationError);

    // Logout
    container.authService.logout(adminAuth.session.token);
    expect(container.authService.getActiveSession()).toBeNull();

    // Verificar validateSession rechaza sesión sin 2FA si el usuario requiere 2FA
    const rawUser = container.authRepo.findUserByEmail("admin@mdgtyed.com")!;
    container.authRepo.saveSession({
      token: "ses_unverified",
      userId: rawUser.id,
      role: "ORGANIZER",
      twoFactorVerified: false,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    expect(() => container.authService.validateSession("ses_unverified")).toThrow(
      TwoFactorRequiredError
    );

    // Verificar registro completo en AuditLogService
    const actions = container.auditService.getAllHistory().map((e) => e.action);
    expect(actions).toContain("AUTH_2FA_VERIFIED");
    expect(actions).toContain("AUTH_LOGIN_SUCCESS");
    expect(actions).toContain("ADMIN_USER_CREATED");
    expect(actions).toContain("ADMIN_ROLE_CHANGED");
    expect(actions).toContain("ADMIN_2FA_TOGGLED");
    expect(actions).toContain("AUTH_LOGOUT");
  });

  it("LocalStorageAuthRepository persiste usuarios y sesión en mdgtyed_users_v1 y mdgtyed_session_v1", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });

    const repo1 = new LocalStorageAuthRepository();
    SeedDataInitializer.seedUsersIfEmpty(repo1);
    expect(store.has(USERS_STORAGE_KEY)).toBe(true);

    repo1.saveSession({
      token: "ses_local_test",
      userId: "usr_admin_01",
      role: "ORGANIZER",
      twoFactorVerified: true,
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    expect(store.has(SESSION_STORAGE_KEY)).toBe(true);

    // Nueva instancia hidrata desde localStorage
    const repo2 = new LocalStorageAuthRepository();
    expect(repo2.findAllUsers()).toHaveLength(3);
    expect(repo2.getActiveSession()?.token).toBe("ses_local_test");
  });

  it("Audita AUTH_LOGIN_FAILED / AUTH_2FA_FAILED y /api/engine responde 401/403 ante accesos no autorizados", async () => {
    const container = createAuthTestContainer();

    await expect(
      container.authService.loginStepOne("admin@mdgtyed.com", "BadPass")
    ).rejects.toThrow(AuthenticationError);

    const step1 = await container.authService.loginStepOne(
      "admin@mdgtyed.com",
      "Admin2026!"
    );
    if (step1.status !== "2FA_REQUIRED") throw new Error("Expected 2FA");
    const badCode = step1.demoOtpCode === "000000" ? "111111" : "000000";
    await expect(
      container.authService.verifyTwoFactor(step1.challengeId, badCode)
    ).rejects.toThrow(InvalidTwoFactorCodeError);

    const actions = container.auditService.getAllHistory().map((e) => e.action);
    expect(actions).toContain("AUTH_LOGIN_FAILED");
    expect(actions).toContain("AUTH_2FA_FAILED");

    // GET /api/engine con rol elevado sin token -> 401
    const unauthGet = new NextRequest(
      "http://localhost:3000/api/engine?role=ORGANIZER"
    );
    const unauthGetRes = await engineGet(unauthGet);
    expect(unauthGetRes.status).toBe(401);

    // POST /api/engine protegido sin token -> 401
    const unauthPost = new NextRequest("http://localhost:3000/api/engine", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "CREATE_TOURNAMENT", name: "Hack" }),
    });
    const unauthPostRes = await enginePost(unauthPost);
    expect(unauthPostRes.status).toBe(401);

    // Autenticar como REFEREE vía API y comprobar 403 en CREATE_TOURNAMENT
    const refLoginRes = await enginePost(
      new NextRequest("http://localhost:3000/api/engine", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "AUTH_LOGIN_STEP_ONE",
          email: "arbitro@mdgtyed.com",
          password: "Arbitro2026!",
        }),
      })
    );
    const refLoginJson = (await refLoginRes.json()) as {
      challengeId: string;
      demoOtpCode: string;
    };
    const refVerifyRes = await enginePost(
      new NextRequest("http://localhost:3000/api/engine", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "AUTH_VERIFY_2FA",
          challengeId: refLoginJson.challengeId,
          code: refLoginJson.demoOtpCode,
        }),
      })
    );
    const refVerifyJson = (await refVerifyRes.json()) as {
      session: { token: string };
    };

    const forbiddenPostRes = await enginePost(
      new NextRequest("http://localhost:3000/api/engine", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${refVerifyJson.session.token}`,
        },
        body: JSON.stringify({
          action: "CREATE_TOURNAMENT",
          role: "ORGANIZER",
          name: "Intento Escalación",
        }),
      })
    );
    expect(forbiddenPostRes.status).toBe(403);
  });
});

import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { ConcurrencyConflictError } from "@/domain/errors/DomainError";
import {
  checkResendCooldown,
  hashPassword,
  issueOtpForUser,
  MAX_OTP_ATTEMPTS,
  validateAndConsumeOtp,
} from "@/infrastructure/auth/otp";
import { signSessionToken } from "@/infrastructure/auth/session";
import { PrismaTournamentRepository } from "@/infrastructure/repositories/PrismaTournamentRepository";
import {
  PATCH as tournamentPatch,
  GET as tournamentGet,
} from "@/app/api/tournaments/[id]/route";

const prisma = new PrismaClient();
const testUserEmail = `vitest_auth_${Date.now()}@mdgtyed.test`;
const testTournamentId = `trn_vitest_${Date.now().toString(36)}`;
let testUserId = "";

describe("Persistencia SQLite/Prisma, OTP 2FA, Concurrencia y RBAC en Servidor", () => {
  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Test Organizer SQLite",
        email: testUserEmail,
        passwordHash: await hashPassword("TestPass123!"),
        role: "ORGANIZER",
        twoFactorEnabled: true,
      },
    });
    testUserId = user.id;
  });

  afterAll(async () => {
    await prisma.tournamentRecord.deleteMany({
      where: { id: testTournamentId },
    });
    await prisma.user.deleteMany({
      where: { email: testUserEmail },
    });
    await prisma.$disconnect();
  });

  it("Emite OTP de 6 dígitos, valida consumo único e impide reutilización", async () => {
    const { code, record } = await issueOtpForUser({
      userId: testUserId,
      purpose: "LOGIN",
      db: prisma,
    });

    expect(code).toMatch(/^\d{6}$/);
    expect(record.used).toBe(false);
    expect(record.attempts).toBe(0);

    // Cooldown activo de 30s inmediatamente después de emitir
    const cooldown = await checkResendCooldown({
      userId: testUserId,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(cooldown.allowed).toBe(false);
    expect(cooldown.waitSeconds).toBeGreaterThan(0);

    const okResult = await validateAndConsumeOtp({
      userId: testUserId,
      code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(okResult.ok).toBe(true);

    // No se puede reutilizar el mismo código consumido
    const replayResult = await validateAndConsumeOtp({
      userId: testUserId,
      code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(replayResult.ok).toBe(false);
  });

  it("Rechaza códigos OTP expirados", async () => {
    const { code } = await issueOtpForUser({
      userId: testUserId,
      purpose: "LOGIN",
      expiresInMs: -5_000, // Ya expirado
      db: prisma,
    });

    const res = await validateAndConsumeOtp({
      userId: testUserId,
      code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("EXPIRED");
    }
  });

  it(`Bloquea el código OTP tras ${MAX_OTP_ATTEMPTS} intentos fallidos consecutivos`, async () => {
    const { code } = await issueOtpForUser({
      userId: testUserId,
      purpose: "LOGIN",
      db: prisma,
    });

    const wrongCode = code === "000000" ? "999999" : "000000";

    for (let i = 1; i < MAX_OTP_ATTEMPTS; i++) {
      const attempt = await validateAndConsumeOtp({
        userId: testUserId,
        code: wrongCode,
        purpose: "LOGIN",
        db: prisma,
      });
      expect(attempt.ok).toBe(false);
      if (!attempt.ok) {
        expect(attempt.reason).toBe("INVALID_CODE");
        expect(attempt.attemptsRemaining).toBe(MAX_OTP_ATTEMPTS - i);
      }
    }

    // 5to intento fallido -> LOCKED
    const locked = await validateAndConsumeOtp({
      userId: testUserId,
      code: wrongCode,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(locked.ok).toBe(false);
    if (!locked.ok) {
      expect(locked.reason).toBe("LOCKED");
      expect(locked.attemptsRemaining).toBe(0);
    }

    // Incluso con el código correcto ya no debe permitir acceso
    const afterLock = await validateAndConsumeOtp({
      userId: testUserId,
      code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(afterLock.ok).toBe(false);
  });

  it("PrismaTournamentRepository persiste en SQLite, registra auditoría y bloquea conflictos de versión (409)", async () => {
    const repo = new PrismaTournamentRepository(prisma);
    const tournament = new TournamentBuilder()
      .setId(testTournamentId)
      .setBasicInfo("Torneo Vitest SQLite", "Org SQLite", false)
      .setDiscipline("TRADITIONAL_SPORT", "FOOTBALL")
      .setFormat("ROUND_ROBIN", "SINGLE_MATCH", 4)
      .setScoringStrategy("FOOTBALL_3_1_0")
      .setTieBreakOrder(["GOAL_DIFFERENCE", "GOALS_FOR"])
      .addInitialParticipants([
        new Participant({ id: "p1", name: "Club Alfa", tag: "ALFA" }),
        new Participant({ id: "p2", name: "Club Beta", tag: "BETA" }),
        new Participant({ id: "p3", name: "Club Gamma", tag: "GAM" }),
      ])
      .build();

    const created = await repo.createWithAudit({
      tournament,
      ownerId: testUserId,
      actorName: "Test Organizer SQLite",
      actorRole: "ORGANIZER",
    });

    const initialVer = created.record.version;
    expect(initialVer).toBe(tournament.version);
    expect(created.auditLogs).toHaveLength(1);

    const loaded = await repo.findById(testTournamentId);
    expect(loaded).not.toBeNull();
    expect(loaded!.tournament.name).toBe("Torneo Vitest SQLite");
    expect(loaded!.tournament.getParticipants()).toHaveLength(3);

    loaded!.tournament.openRegistration();
    const updated = await repo.saveMutationWithAudit({
      tournament: loaded!.tournament,
      expectedVersion: initialVer,
      actorUserId: testUserId,
      actorName: "Test Organizer SQLite",
      actorRole: "ORGANIZER",
      action: "OPEN_REGISTRATION",
      reason: "Prueba transaccional",
    });
    expect(updated.record.version).toBe(initialVer + 1);
    expect(updated.tournament.getStatus()).toBe("REGISTRATION_OPEN");

    // Intento concurrente con expectedVersion obsoleta debe fallar con ConcurrencyConflictError
    await expect(
      repo.saveMutationWithAudit({
        tournament: updated.tournament,
        expectedVersion: initialVer,
        actorUserId: testUserId,
        actorName: "Test Organizer SQLite",
        actorRole: "ORGANIZER",
        action: "CLOSE_REGISTRATION",
      })
    ).rejects.toThrow(ConcurrencyConflictError);
  });

  it("Endpoints /api/tournaments/[id] aplican RBAC estricto en servidor y devuelven 403/409", async () => {
    const repo = new PrismaTournamentRepository(prisma);
    const current = await repo.findById(testTournamentId);
    const currentVer = current!.record.version;

    // Torneo es privado (isPublished: false): anónimo debe recibir 403
    const anonReq = new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`);
    const anonRes = await tournamentGet(anonReq, {
      params: Promise.resolve({ id: testTournamentId }),
    });
    expect(anonRes.status).toBe(403);

    // SPECTATOR autenticado intentando PATCH recibe 403
    const specToken = await signSessionToken({
      userId: "usr_spec_test",
      email: "spec@mdgtyed.test",
      name: "Spec Test",
      role: "SPECTATOR",
      twoFactorVerified: true,
    });
    const specReq = new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${specToken}`,
      },
      body: JSON.stringify({ action: "CLOSE_REGISTRATION", expectedVersion: currentVer }),
    });
    const specRes = await tournamentPatch(specReq, {
      params: Promise.resolve({ id: testTournamentId }),
    });
    expect(specRes.status).toBe(403);

    // SCOREKEEPER intentando acción administrativa recibe 403
    const scoreToken = await signSessionToken({
      userId: "usr_score_test",
      email: "score@mdgtyed.test",
      name: "Scorekeeper Test",
      role: "SCOREKEEPER",
      twoFactorVerified: true,
    });
    const scoreReq = new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${scoreToken}`,
      },
      body: JSON.stringify({
        action: "TOGGLE_PUBLISH",
        isPublished: true,
        expectedVersion: currentVer,
      }),
    });
    const scoreRes = await tournamentPatch(scoreReq, {
      params: Promise.resolve({ id: testTournamentId }),
    });
    expect(scoreRes.status).toBe(403);

    // ORGANIZER con versión obsoleta recibe 409 Conflict
    const orgToken = await signSessionToken({
      userId: testUserId,
      email: testUserEmail,
      name: "Test Organizer SQLite",
      role: "ORGANIZER",
      twoFactorVerified: true,
    });
    const conflictReq = new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${orgToken}`,
      },
      body: JSON.stringify({
        action: "TOGGLE_PUBLISH",
        isPublished: true,
        expectedVersion: currentVer - 1,
      }),
    });
    const conflictRes = await tournamentPatch(conflictReq, {
      params: Promise.resolve({ id: testTournamentId }),
    });
    expect(conflictRes.status).toBe(409);
  });
});

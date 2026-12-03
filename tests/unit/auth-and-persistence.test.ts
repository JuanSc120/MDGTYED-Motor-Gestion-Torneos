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
import {
  getEffectiveTournamentRole,
  getTournamentPermissions,
} from "@/infrastructure/auth/permissions";
import { signSessionToken } from "@/infrastructure/auth/session";
import { PrismaTournamentRepository } from "@/infrastructure/repositories/PrismaTournamentRepository";
import { GET as adminUsersGet } from "@/app/api/admin/users/route";
import {
  PATCH as tournamentPatch,
  GET as tournamentGet,
  DELETE as tournamentDelete,
} from "@/app/api/tournaments/[id]/route";
import { POST as tournamentStaffPost } from "@/app/api/tournaments/[id]/staff/route";

const prisma = new PrismaClient();
const stamp = Date.now().toString(36);
const adminEmail = `vitest_admin_${stamp}@mdgtyed.test`;
const ownerEmail = `vitest_owner_${stamp}@mdgtyed.test`;
const otherEmail = `vitest_other_${stamp}@mdgtyed.test`;
const testTournamentId = `trn_vitest_${stamp}`;

let adminId = "";
let ownerId = "";
let otherId = "";

describe("SaaS Auth (ADMIN vs USER), Permisos por Propiedad/Staff, OTP 2FA y SQLite", () => {
  beforeAll(async () => {
    const passHash = await hashPassword("TestPass123!");
    const [admin, owner, other] = await Promise.all([
      prisma.user.create({
        data: {
          name: "Vitest Global Admin",
          email: adminEmail,
          passwordHash: passHash,
          role: "ADMIN",
          twoFactorEnabled: true,
        },
      }),
      prisma.user.create({
        data: {
          name: "Vitest Owner User",
          email: ownerEmail,
          passwordHash: passHash,
          role: "USER",
          twoFactorEnabled: true,
        },
      }),
      prisma.user.create({
        data: {
          name: "Vitest Other User",
          email: otherEmail,
          passwordHash: passHash,
          role: "USER",
          twoFactorEnabled: true,
        },
      }),
    ]);
    adminId = admin.id;
    ownerId = owner.id;
    otherId = other.id;
  });

  afterAll(async () => {
    await prisma.tournamentRecord.deleteMany({
      where: { id: testTournamentId },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, ownerEmail, otherEmail] } },
    });
    await prisma.$disconnect();
  });

  it("Calcula correctamente roles efectivos y matriz de permisos por torneo", () => {
    const adminSession = {
      userId: adminId,
      email: adminEmail,
      name: "Admin",
      role: "ADMIN" as const,
      twoFactorVerified: true,
    };
    const ownerSession = {
      userId: ownerId,
      email: ownerEmail,
      name: "Owner",
      role: "USER" as const,
      twoFactorVerified: true,
    };
    const otherSession = {
      userId: otherId,
      email: otherEmail,
      name: "Other",
      role: "USER" as const,
      twoFactorVerified: true,
    };

    const trn = { ownerId };
    const staff = [{ userId: otherId, role: "SCOREKEEPER" }];

    expect(getEffectiveTournamentRole(null, trn, staff)).toBe("SPECTATOR");
    expect(getEffectiveTournamentRole(adminSession, trn, [])).toBe("ADMIN");
    expect(getEffectiveTournamentRole(ownerSession, trn, [])).toBe("OWNER");
    expect(getEffectiveTournamentRole(otherSession, trn, staff)).toBe("SCOREKEEPER");
    expect(getEffectiveTournamentRole(otherSession, trn, [])).toBe("SPECTATOR");

    expect(getTournamentPermissions("ADMIN", adminSession)).toEqual({
      canManageTournament: true,
      canOperateMatches: true,
      canAccessAdminPanel: true,
      canCreateTournament: true,
    });
    expect(getTournamentPermissions("OWNER", ownerSession)).toEqual({
      canManageTournament: true,
      canOperateMatches: true,
      canAccessAdminPanel: false,
      canCreateTournament: true,
    });
    expect(getTournamentPermissions("SCOREKEEPER", otherSession)).toEqual({
      canManageTournament: false,
      canOperateMatches: true,
      canAccessAdminPanel: false,
      canCreateTournament: true,
    });
    expect(getTournamentPermissions("SPECTATOR", null)).toEqual({
      canManageTournament: false,
      canOperateMatches: false,
      canAccessAdminPanel: false,
      canCreateTournament: false,
    });
  });

  it("Emite OTP de 6 dígitos, valida consumo único, expiración y bloqueo tras 5 fallos", async () => {
    const { code, record } = await issueOtpForUser({
      userId: ownerId,
      purpose: "LOGIN",
      db: prisma,
    });

    expect(code).toMatch(/^\d{6}$/);
    expect(record.used).toBe(false);

    const cooldown = await checkResendCooldown({
      userId: ownerId,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(cooldown.allowed).toBe(false);

    const okResult = await validateAndConsumeOtp({
      userId: ownerId,
      code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(okResult.ok).toBe(true);

    const replayResult = await validateAndConsumeOtp({
      userId: ownerId,
      code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(replayResult.ok).toBe(false);

    // Expirado
    const expired = await issueOtpForUser({
      userId: ownerId,
      purpose: "LOGIN",
      expiresInMs: -5_000,
      db: prisma,
    });
    const expiredCheck = await validateAndConsumeOtp({
      userId: ownerId,
      code: expired.code,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(expiredCheck.ok).toBe(false);
    if (!expiredCheck.ok) {
      expect(expiredCheck.reason).toBe("EXPIRED");
    }

    // Bloqueo tras MAX_OTP_ATTEMPTS
    const lockable = await issueOtpForUser({
      userId: ownerId,
      purpose: "LOGIN",
      db: prisma,
    });
    const wrongCode = lockable.code === "000000" ? "999999" : "000000";
    for (let i = 1; i < MAX_OTP_ATTEMPTS; i++) {
      await validateAndConsumeOtp({
        userId: ownerId,
        code: wrongCode,
        purpose: "LOGIN",
        db: prisma,
      });
    }
    const locked = await validateAndConsumeOtp({
      userId: ownerId,
      code: wrongCode,
      purpose: "LOGIN",
      db: prisma,
    });
    expect(locked.ok).toBe(false);
    if (!locked.ok) {
      expect(locked.reason).toBe("LOCKED");
    }
  });

  it("Aplica aislamiento OWNER / SCOREKEEPER / SPECTATOR y control /admin en endpoints HTTP", async () => {
    const repo = new PrismaTournamentRepository(prisma);
    const tournament = new TournamentBuilder()
      .setId(testTournamentId)
      .setBasicInfo("Torneo Privado Vitest", "Owner Vitest", false)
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
      ownerId,
      actorName: "Vitest Owner User",
      actorRole: "OWNER",
    });
    expect(created.record.ownerId).toBe(ownerId);

    const adminToken = await signSessionToken({
      userId: adminId,
      email: adminEmail,
      name: "Vitest Global Admin",
      role: "ADMIN",
      twoFactorVerified: true,
    });
    const ownerToken = await signSessionToken({
      userId: ownerId,
      email: ownerEmail,
      name: "Vitest Owner User",
      role: "USER",
      twoFactorVerified: true,
    });
    const otherToken = await signSessionToken({
      userId: otherId,
      email: otherEmail,
      name: "Vitest Other User",
      role: "USER",
      twoFactorVerified: true,
    });

    // /api/admin/users: USER -> 403, ADMIN -> 200
    const adminForbiddenRes = await adminUsersGet(
      new NextRequest("http://localhost/api/admin/users", {
        headers: { cookie: `mdgtyed_session=${ownerToken}` },
      })
    );
    expect(adminForbiddenRes.status).toBe(403);

    const adminOkRes = await adminUsersGet(
      new NextRequest("http://localhost/api/admin/users", {
        headers: { cookie: `mdgtyed_session=${adminToken}` },
      })
    );
    expect(adminOkRes.status).toBe(200);

    // Torneo privado: anónimo y otherUser no autorizado reciben 403; owner recibe 200
    const anonGetRes = await tournamentGet(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(anonGetRes.status).toBe(403);

    const otherGetRes = await tournamentGet(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        headers: { cookie: `mdgtyed_session=${otherToken}` },
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(otherGetRes.status).toBe(403);

    const ownerGetRes = await tournamentGet(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        headers: { cookie: `mdgtyed_session=${ownerToken}` },
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(ownerGetRes.status).toBe(200);

    // otherUser sin staff recibe 403 al intentar PATCH o DELETE
    const otherPatchRes = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${otherToken}`,
        },
        body: JSON.stringify({
          action: "OPEN_REGISTRATION",
          expectedVersion: created.record.version,
        }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(otherPatchRes.status).toBe(403);

    const otherDeleteRes = await tournamentDelete(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "DELETE",
        headers: { cookie: `mdgtyed_session=${otherToken}` },
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(otherDeleteRes.status).toBe(403);

    // OWNER prepara el torneo hasta IN_PROGRESS
    const openRes = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${ownerToken}`,
        },
        body: JSON.stringify({
          action: "OPEN_REGISTRATION",
          expectedVersion: created.record.version,
        }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(openRes.status).toBe(200);

    const genRes = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${ownerToken}`,
        },
        body: JSON.stringify({ action: "CLOSE_AND_GENERATE_FIXTURE" }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(genRes.status).toBe(200);

    const startRes = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${ownerToken}`,
        },
        body: JSON.stringify({ action: "START_TOURNAMENT" }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    const startedBody = (await startRes.json()) as {
      tournament: { version: number; matches: Array<{ id: string; isBye: boolean }> };
    };
    expect(startRes.status).toBe(200);
    const playableMatch = startedBody.tournament.matches.find((m) => !m.isBye)!;

    // OWNER invita a otherUser como SCOREKEEPER del torneo
    const staffRes = await tournamentStaffPost(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}/staff`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${ownerToken}`,
        },
        body: JSON.stringify({ email: otherEmail }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(staffRes.status).toBe(201);

    // Ahora otherUser (SCOREKEEPER) puede iniciar el partido (200) pero no cambiar visibilidad/reglas (403)
    const skStartMatchRes = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${otherToken}`,
        },
        body: JSON.stringify({
          action: "MATCH_TRANSITION",
          transition: "START_MATCH",
          matchId: playableMatch.id,
          expectedVersion: startedBody.tournament.version,
        }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(skStartMatchRes.status).toBe(200);

    const skForbiddenPublish = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${otherToken}`,
        },
        body: JSON.stringify({
          action: "TOGGLE_PUBLISH",
          isPublished: true,
        }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(skForbiddenPublish.status).toBe(403);

    // Concurrencia optimista: versión obsoleta devuelve 409 Conflict
    const conflictRes = await tournamentPatch(
      new NextRequest(`http://localhost/api/tournaments/${testTournamentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${ownerToken}`,
        },
        body: JSON.stringify({
          action: "TOGGLE_PUBLISH",
          isPublished: true,
          expectedVersion: 1,
        }),
      }),
      { params: Promise.resolve({ id: testTournamentId }) }
    );
    expect(conflictRes.status).toBe(409);

    // También directamente en repositorio lanza ConcurrencyConflictError
    const latest = await repo.findById(testTournamentId);
    await expect(
      repo.saveMutationWithAudit({
        tournament: latest!.tournament,
        expectedVersion: 0,
        actorUserId: ownerId,
        actorName: "Owner",
        actorRole: "OWNER",
        action: "TOGGLE_PUBLISH",
      })
    ).rejects.toThrow(ConcurrencyConflictError);
  });
});

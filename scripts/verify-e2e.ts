import "dotenv/config";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
const ADMIN_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD?.trim() || "";

const prisma = new PrismaClient();

function extractCookie(setCookieHeader: string | null, cookieName: string): string {
  if (!setCookieHeader) return "";
  const parts = setCookieHeader.split(",");
  for (const part of parts) {
    const match = part.match(new RegExp(`${cookieName}=([^;]+)`));
    if (match?.[1]) return match[1];
  }
  return "";
}

async function completeLoginWithOtp(email: string, password: string): Promise<{
  token: string;
  role: string;
}> {
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginData = (await loginRes.json()) as { status?: string; error?: string };
  assert.equal(
    loginRes.status,
    200,
    `Login falló para ${email}: ${loginData.error ?? loginRes.status}`
  );
  assert.equal(loginData.status, "OTP_REQUIRED");

  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  const otpRow = await prisma.verificationCode.findFirst({
    where: { userId: user.id, used: false, purpose: "LOGIN" },
    orderBy: { createdAt: "desc" },
  });
  assert.ok(otpRow, `No se encontró VerificationCode para ${email}`);

  const controlledOtp = "739204";
  await prisma.verificationCode.update({
    where: { id: otpRow.id },
    data: { codeHash: await bcrypt.hash(controlledOtp, 8) },
  });

  const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code: controlledOtp, purpose: "LOGIN" }),
  });
  const verifyData = (await verifyRes.json()) as {
    status?: string;
    user?: { role: string };
    error?: string;
  };
  assert.equal(
    verifyRes.status,
    200,
    `Verify OTP falló para ${email}: ${verifyData.error ?? verifyRes.status}`
  );
  assert.equal(verifyData.status, "AUTHENTICATED");

  const token = extractCookie(verifyRes.headers.get("set-cookie"), "mdgtyed_session");
  assert.ok(token.length > 20, `No se recibió cookie JWT HttpOnly para ${email}`);
  return { token, role: verifyData.user?.role ?? "" };
}

async function registerAndVerifyUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; role: string }> {
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: params.name,
      email: params.email,
      password: params.password,
      role: "ADMIN", // Intento de escalamiento que el servidor debe ignorar
    }),
  });
  const regData = (await regRes.json()) as {
    status?: string;
    role?: string;
    error?: string;
  };
  assert.equal(regRes.status, 201, `Registro falló: ${regData.error ?? regRes.status}`);
  assert.equal(regData.role, "USER", "El registro público debe forzar el rol USER");

  const user = await prisma.user.findUniqueOrThrow({ where: { email: params.email } });
  const otpRow = await prisma.verificationCode.findFirst({
    where: { userId: user.id, used: false, purpose: "REGISTER" },
    orderBy: { createdAt: "desc" },
  });
  assert.ok(otpRow, `No se encontró VerificationCode REGISTER para ${params.email}`);

  const controlledOtp = "518462";
  await prisma.verificationCode.update({
    where: { id: otpRow.id },
    data: { codeHash: await bcrypt.hash(controlledOtp, 8) },
  });

  const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: params.email,
      code: controlledOtp,
      purpose: "REGISTER",
    }),
  });
  const verifyData = (await verifyRes.json()) as {
    status?: string;
    user?: { role: string };
  };
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyData.user?.role, "USER");

  const token = extractCookie(verifyRes.headers.get("set-cookie"), "mdgtyed_session");
  assert.ok(token.length > 20);
  return { token, role: verifyData.user?.role ?? "" };
}

async function main() {
  assert.ok(ADMIN_EMAIL && ADMIN_PASSWORD, "Faltan ADMIN_EMAIL / ADMIN_INITIAL_PASSWORD en .env");
  console.info(`[E2E] Verificando plataforma abierta SaaS contra ${BASE_URL} ...`);

  const stamp = Date.now().toString(36);
  const user1Email = `e2e_owner_${stamp}@mdgtyed-e2e.test`;
  const user2Email = `e2e_staff_${stamp}@mdgtyed-e2e.test`;
  let createdTournamentId = "";

  try {
    // Escenario A: Admin único
    const adminAuth = await completeLoginWithOtp(ADMIN_EMAIL, ADMIN_PASSWORD);
    assert.equal(adminAuth.role, "ADMIN");

    const adminUsersRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { cookie: `mdgtyed_session=${adminAuth.token}` },
    });
    assert.equal(adminUsersRes.status, 200, "Admin debe recibir 200 en /api/admin/users");
    const adminUsersData = (await adminUsersRes.json()) as {
      users: Array<{ email: string; role: string }>;
    };
    assert.ok(
      !adminUsersData.users.some(
        (u) => u.email.endsWith("@mdgtyed.edu.co") || u.email.endsWith("@mdgtyed.com")
      ),
      "No deben existir cuentas demo heredadas"
    );
    console.info("[E2E] Escenario A OK -> Admin único verificado con acceso 200 a /api/admin/users.");

    // Escenario B: Registro abierto USER -> 403 en /admin, 201 en POST /api/tournaments, 200 en PATCH propio
    const user1Auth = await registerAndVerifyUser({
      name: "Organizador Público E2E",
      email: user1Email,
      password: "UserPass2026*",
    });

    const user1AdminRes = await fetch(`${BASE_URL}/api/admin/users`, {
      headers: { cookie: `mdgtyed_session=${user1Auth.token}` },
    });
    assert.equal(user1AdminRes.status, 403, "USER común no puede acceder a /api/admin/users");

    const createRes = await fetch(`${BASE_URL}/api/tournaments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${user1Auth.token}`,
      },
      body: JSON.stringify({
        name: `Torneo SaaS E2E ${stamp}`,
        organizer: "Comunidad E2E",
        isPublished: true,
        category: "TRADITIONAL_SPORT",
        disciplineId: "FOOTBALL",
        format: "ROUND_ROBIN",
        seriesFormat: "SINGLE_MATCH",
        maxParticipants: 4,
        minParticipants: 3,
        scoringStrategyKey: "FOOTBALL_3_1_0",
        tieBreakOrder: ["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR"],
        initialParticipants: [
          { name: "E2E Club Uno", tag: "UNO" },
          { name: "E2E Club Dos", tag: "DOS" },
          { name: "E2E Club Tres", tag: "TRES" },
        ],
      }),
    });
    const createData = (await createRes.json()) as {
      tournament?: { id: string; version: number };
      error?: string;
    };
    assert.equal(createRes.status, 201, `POST /api/tournaments falló: ${createData.error}`);
    createdTournamentId = createData.tournament?.id ?? "";
    assert.ok(createdTournamentId);

    const openRes = await fetch(`${BASE_URL}/api/tournaments/${createdTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${user1Auth.token}`,
      },
      body: JSON.stringify({ action: "OPEN_REGISTRATION" }),
    });
    assert.equal(openRes.status, 200, "Propietario debe poder mutar su torneo");
    console.info("[E2E] Escenario B OK -> Usuario público registró cuenta USER, recibió 403 en /admin y creó torneo propio.");

    // Escenario C: Aislamiento de propiedad frente a otro usuario USER2
    const user2Auth = await registerAndVerifyUser({
      name: "Segundo Usuario E2E",
      email: user2Email,
      password: "UserPass2026*",
    });

    const user2ReadRes = await fetch(`${BASE_URL}/api/tournaments/${createdTournamentId}`, {
      headers: { cookie: `mdgtyed_session=${user2Auth.token}` },
    });
    assert.equal(user2ReadRes.status, 200);
    const user2ReadData = (await user2ReadRes.json()) as { effectiveRole: string };
    assert.equal(user2ReadData.effectiveRole, "SPECTATOR");

    const user2PatchForbidden = await fetch(
      `${BASE_URL}/api/tournaments/${createdTournamentId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${user2Auth.token}`,
        },
        body: JSON.stringify({ action: "CLOSE_AND_GENERATE_FIXTURE" }),
      }
    );
    assert.equal(user2PatchForbidden.status, 403, "Ajeno no puede modificar torneo de User1");

    const user2DeleteForbidden = await fetch(
      `${BASE_URL}/api/tournaments/${createdTournamentId}`,
      {
        method: "DELETE",
        headers: { cookie: `mdgtyed_session=${user2Auth.token}` },
      }
    );
    assert.equal(user2DeleteForbidden.status, 403, "Ajeno no puede eliminar torneo de User1");
    console.info("[E2E] Escenario C OK -> Aislamiento de propiedad bloqueó con 403 a tercero.");

    // Escenario D: Invitación de User2 como SCOREKEEPER del torneo X
    const inviteRes = await fetch(
      `${BASE_URL}/api/tournaments/${createdTournamentId}/staff`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${user1Auth.token}`,
        },
        body: JSON.stringify({ email: user2Email }),
      }
    );
    assert.equal(inviteRes.status, 201, "Owner debe poder invitar planillero por correo");

    await fetch(`${BASE_URL}/api/tournaments/${createdTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${user1Auth.token}`,
      },
      body: JSON.stringify({ action: "CLOSE_AND_GENERATE_FIXTURE" }),
    });
    const startRes = await fetch(`${BASE_URL}/api/tournaments/${createdTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${user1Auth.token}`,
      },
      body: JSON.stringify({ action: "START_TOURNAMENT" }),
    });
    const startData = (await startRes.json()) as {
      tournament: { matches: Array<{ id: string; isBye: boolean }> };
    };
    const playableMatch = startData.tournament.matches.find((m) => !m.isBye)!;

    const skMatchRes = await fetch(`${BASE_URL}/api/tournaments/${createdTournamentId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        cookie: `mdgtyed_session=${user2Auth.token}`,
      },
      body: JSON.stringify({
        action: "MATCH_TRANSITION",
        transition: "START_MATCH",
        matchId: playableMatch.id,
      }),
    });
    assert.equal(skMatchRes.status, 200, "Planillero asignado debe poder operar partidos (200)");

    const skRulesForbidden = await fetch(
      `${BASE_URL}/api/tournaments/${createdTournamentId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: `mdgtyed_session=${user2Auth.token}`,
        },
        body: JSON.stringify({ action: "TOGGLE_PUBLISH", isPublished: false }),
      }
    );
    assert.equal(
      skRulesForbidden.status,
      403,
      "Planillero asignado NO debe poder modificar reglas ni visibilidad (403)"
    );
    console.info("[E2E] Escenario D OK -> Staff SCOREKEEPER opera partidos (200) y recibe 403 en estructura/reglas.");

    // Escenario E: Limpieza total
    const deleteRes = await fetch(`${BASE_URL}/api/tournaments/${createdTournamentId}`, {
      method: "DELETE",
      headers: { cookie: `mdgtyed_session=${user1Auth.token}` },
    });
    assert.equal(deleteRes.status, 200, "Owner debe poder eliminar su torneo temporal");
    createdTournamentId = "";
  } finally {
    if (createdTournamentId) {
      await prisma.tournamentRecord.deleteMany({ where: { id: createdTournamentId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [user1Email, user2Email] } },
    });
  }

  const remainingUsers = await prisma.user.findMany({ select: { email: true, role: true } });
  const remainingTournaments = await prisma.tournamentRecord.count();
  console.info(
    `[E2E] Escenario E OK -> Limpieza completa. Usuarios restantes: ${remainingUsers.length} (${remainingUsers[0]?.email}:${remainingUsers[0]?.role}) | Torneos restantes: ${remainingTournaments}`
  );
  console.info("[E2E] VERIFICACIÓN COMPLETA EXITOSA.");
}

main()
  .catch((err) => {
    console.error("[E2E ERROR]", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

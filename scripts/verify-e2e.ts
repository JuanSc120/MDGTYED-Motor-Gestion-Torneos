import "dotenv/config";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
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

async function main() {
  console.info(`[E2E] Verificando MDGTYED contra ${BASE_URL} ...`);

  // 1. Login con admin@mdgtyed.edu.co (dispara correo OTP real vía Gmail SMTP o fallback)
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@mdgtyed.edu.co",
      password: "Mdgt2026*",
    }),
  });
  const loginData = (await loginRes.json()) as {
    status: string;
    email: string;
    delivery?: { delivered: boolean; fallbackMode: boolean; previewUrl?: string };
    error?: string;
  };
  assert.equal(loginRes.status, 200, `Login falló: ${loginData.error ?? loginRes.status}`);
  assert.equal(loginData.status, "OTP_REQUIRED");
  console.info(
    `[E2E] 1/5 Login válido -> OTP emitido. Gmail/SMTP fallbackMode=${Boolean(loginData.delivery?.fallbackMode)} delivered=${Boolean(loginData.delivery?.delivered)}`
  );

  // 2. Verificar registro VerificationCode en SQLite y vincular OTP E2E controlado para completar 2FA HTTP real
  const adminUser = await prisma.user.findUniqueOrThrow({
    where: { email: "admin@mdgtyed.edu.co" },
  });
  const latestCode = await prisma.verificationCode.findFirst({
    where: { userId: adminUser.id, used: false, purpose: "LOGIN" },
    orderBy: { createdAt: "desc" },
  });
  assert.ok(latestCode, "No se encontró el registro VerificationCode en SQLite tras /api/auth/login");

  const e2eOtp = "482913";
  await prisma.verificationCode.update({
    where: { id: latestCode.id },
    data: { codeHash: await bcrypt.hash(e2eOtp, 8) },
  });

  // 3. Verificación en /api/auth/verify-otp y obtención de cookie JWT HttpOnly
  const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@mdgtyed.edu.co",
      code: e2eOtp,
      purpose: "LOGIN",
    }),
  });
  const verifyData = (await verifyRes.json()) as {
    status?: string;
    user?: { email: string; role: string };
    error?: string;
  };
  assert.equal(verifyRes.status, 200, `Verify OTP falló: ${verifyData.error ?? verifyRes.status}`);
  assert.equal(verifyData.status, "AUTHENTICATED");
  assert.equal(verifyData.user?.role, "ORGANIZER");

  const sessionToken = extractCookie(verifyRes.headers.get("set-cookie"), "mdgtyed_session");
  assert.ok(sessionToken.length > 20, "No se recibió la cookie HttpOnly mdgtyed_session");
  console.info("[E2E] 2/5 /api/auth/verify-otp OK -> cookie JWT HttpOnly emitida.");

  // 4. Creación de torneo temporal en SQLite vía POST /api/tournaments
  const tempTournamentName = `Torneo E2E Verificación ${Date.now()}`;
  const createRes = await fetch(`${BASE_URL}/api/tournaments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      cookie: `mdgtyed_session=${sessionToken}`,
    },
    body: JSON.stringify({
      name: tempTournamentName,
      organizer: "E2E Verifier",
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
        { name: "E2E Club A", tag: "E2EA" },
        { name: "E2E Club B", tag: "E2EB" },
        { name: "E2E Club C", tag: "E2EC" },
      ],
      openRegistrationImmediately: true,
    }),
  });
  const createData = (await createRes.json()) as {
    tournament?: { id: string; name: string };
    error?: string;
  };
  assert.equal(createRes.status, 201, `POST /api/tournaments falló: ${createData.error}`);
  const createdId = createData.tournament?.id;
  assert.ok(createdId, "No se devolvió el ID del torneo creado");
  console.info(`[E2E] 3/5 Torneo temporal creado en SQLite: ${createdId}`);

  // 5. Consulta pública SIN cookies vía GET /api/tournaments comprobando persistencia en SQLite
  const publicRes = await fetch(`${BASE_URL}/api/tournaments`, {
    method: "GET",
  });
  assert.equal(publicRes.status, 200);
  const publicData = (await publicRes.json()) as {
    tournaments: Array<{ id: string; name: string }>;
  };
  const foundPublic = publicData.tournaments.find((t) => t.id === createdId);
  assert.ok(foundPublic, "El torneo creado no apareció en la consulta pública GET /api/tournaments");
  assert.equal(foundPublic.name, tempTournamentName);
  console.info("[E2E] 4/5 Consulta pública sin cookies confirmó persistencia real en SQLite.");

  // 6. Limpieza del torneo temporal vía DELETE /api/tournaments/[id]
  const deleteRes = await fetch(`${BASE_URL}/api/tournaments/${encodeURIComponent(createdId)}`, {
    method: "DELETE",
    headers: {
      cookie: `mdgtyed_session=${sessionToken}`,
    },
  });
  assert.equal(deleteRes.status, 200, "No se pudo eliminar el torneo temporal E2E");
  console.info(`[E2E] 5/5 Torneo temporal ${createdId} eliminado limpiamente.`);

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

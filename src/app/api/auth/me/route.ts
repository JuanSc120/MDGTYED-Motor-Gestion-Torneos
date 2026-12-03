export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { normalizeAppRole } from "@/infrastructure/auth/roles";
import { clearSessionCookie, getSessionFromRequest } from "@/infrastructure/auth/session";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  if (!dbUser) {
    const response = NextResponse.json({ authenticated: false, user: null });
    clearSessionCookie(response);
    return response;
  }

  return NextResponse.json({
    authenticated: true,
    twoFactorVerified: session.twoFactorVerified,
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: normalizeAppRole(dbUser.role),
      twoFactorEnabled: dbUser.twoFactorEnabled,
      createdAt: dbUser.createdAt.toISOString(),
    },
  });
}

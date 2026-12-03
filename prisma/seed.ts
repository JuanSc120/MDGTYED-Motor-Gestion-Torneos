import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/infrastructure/auth/otp";
import { buildContainer } from "../src/infrastructure/MdgtyedContainer";
import { PrismaTournamentRepository } from "../src/infrastructure/repositories/PrismaTournamentRepository";
import { InMemoryTournamentRepository } from "../src/infrastructure/repositories/InMemoryTournamentRepository";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await hashPassword("Mdgt2026*");

  const organizer = await prisma.user.upsert({
    where: { email: "admin@mdgtyed.edu.co" },
    update: {
      name: "Admin Organizador MDGTYED",
      passwordHash,
      role: "ORGANIZER",
      twoFactorEnabled: true,
    },
    create: {
      id: "usr_seed_organizer",
      name: "Admin Organizador MDGTYED",
      email: "admin@mdgtyed.edu.co",
      passwordHash,
      role: "ORGANIZER",
      twoFactorEnabled: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "arbitro@mdgtyed.edu.co" },
    update: {
      name: "Planillero Oficial MDGTYED",
      passwordHash,
      role: "SCOREKEEPER",
      twoFactorEnabled: true,
    },
    create: {
      id: "usr_seed_scorekeeper",
      name: "Planillero Oficial MDGTYED",
      email: "arbitro@mdgtyed.edu.co",
      passwordHash,
      role: "SCOREKEEPER",
      twoFactorEnabled: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "espectador@mdgtyed.edu.co" },
    update: {
      name: "Espectador MDGTYED",
      passwordHash,
      role: "SPECTATOR",
      twoFactorEnabled: true,
    },
    create: {
      id: "usr_seed_spectator",
      name: "Espectador MDGTYED",
      email: "espectador@mdgtyed.edu.co",
      passwordHash,
      role: "SPECTATOR",
      twoFactorEnabled: true,
    },
  });

  const existingCount = await prisma.tournamentRecord.count();
  if (existingCount === 0) {
    const memoryContainer = buildContainer({ useLocalStorage: false, seed: true });
    const prismaRepo = new PrismaTournamentRepository(prisma);

    const targetIds = ["trn_copa_universitaria_2026", "trn_vct_masters_kickoff"] as const;

    for (const id of targetIds) {
      const domainTournament = memoryContainer.tournamentRepo.findById(id);
      if (!domainTournament) continue;

      const normalizedName =
        id === "trn_copa_universitaria_2026"
          ? "Copa Universitaria de Fútbol 2026"
          : "VCT Masters Kickoff — Valorant";

      // Preservar agregado de dominio completo actualizando nombre de exhibición en el snapshot serializado
      const serialized = InMemoryTournamentRepository.serialize(domainTournament);
      serialized.name = normalizedName;
      const hydrated = InMemoryTournamentRepository.deserialize(serialized);

      await prismaRepo.createWithAudit({
        tournament: hydrated,
        ownerId: organizer.id,
        actorName: organizer.name,
        actorRole: "ORGANIZER",
        reason: `Seed inicial SQLite: ${normalizedName}`,
      });

      const memoryAudit = memoryContainer.auditService.getTournamentHistory(id);
      for (const entry of memoryAudit) {
        await prisma.auditLogRecord.create({
          data: {
            tournamentId: id,
            userId: organizer.id,
            actorName: entry.actor,
            actorRole: entry.role,
            action: entry.action,
            reason: entry.reason,
            previousValueJson:
              entry.previousValue !== undefined ? JSON.stringify(entry.previousValue) : null,
            newValueJson:
              entry.newValue !== undefined ? JSON.stringify(entry.newValue) : null,
          },
        });
      }
    }
  }

  const finalUsers = await prisma.user.count();
  const finalTournaments = await prisma.tournamentRecord.count();
  console.info(
    `[MDGTYED Seed] Usuarios en SQLite: ${finalUsers} | Torneos en SQLite: ${finalTournaments}`
  );
}

main()
  .catch((err) => {
    console.error("[MDGTYED Seed] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

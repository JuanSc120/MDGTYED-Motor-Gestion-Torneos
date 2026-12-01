import { Match } from "@/domain/entities/Match";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";

export class KnockoutGenerator implements IFixtureGenerator {
  public generate(input: FixtureGenerationInput): Match[] {
    const participants = input.participants;
    if (participants.length < 2) {
      throw new ValidationError(
        "Se requieren al menos 2 participantes para generar eliminación directa."
      );
    }

    const phase = input.phases.find((p) => p.type === "PLAYOFF") ?? input.phases[0];
    const phaseName = phase?.name ?? "Eliminatoria";

    let bracketSize = 2;
    while (bracketSize < participants.length) {
      bracketSize *= 2;
    }

    const seeded: Array<string | null> = participants.map((p) => p.id);
    while (seeded.length < bracketSize) {
      seeded.push(null);
    }

    const totalRounds = Math.log2(bracketSize);
    const matches: Match[] = [];

    let previousRoundMatches: Match[] = [];
    const firstRoundCount = bracketSize / 2;

    for (let i = 0; i < firstRoundCount; i++) {
      const homeId = seeded[i] ?? null;
      const awayId = seeded[bracketSize - 1 - i] ?? null;
      const isBye = homeId === null || awayId === null;

      const match = new Match({
        id: `${input.tournamentId}_ko_r1_m${i + 1}`,
        tournamentId: input.tournamentId,
        phaseName,
        round: 1,
        homeParticipantId: homeId,
        awayParticipantId: awayId,
        isKnockoutMatch: true,
        isBye,
      });
      previousRoundMatches.push(match);
      matches.push(match);
    }

    for (let round = 2; round <= totalRounds; round++) {
      const currentRoundMatches: Match[] = [];
      for (let i = 0; i < previousRoundMatches.length; i += 2) {
        const left = previousRoundMatches[i];
        const right = previousRoundMatches[i + 1];
        const homeFromBye = left?.isBye ? left.getWinnerId() : null;
        const awayFromBye = right?.isBye ? right.getWinnerId() : null;

        const match = new Match({
          id: `${input.tournamentId}_ko_r${round}_m${i / 2 + 1}`,
          tournamentId: input.tournamentId,
          phaseName,
          round,
          homeParticipantId: homeFromBye,
          awayParticipantId: awayFromBye,
          isKnockoutMatch: true,
          isBye: false,
        });
        currentRoundMatches.push(match);
        matches.push(match);
      }
      previousRoundMatches = currentRoundMatches;
    }

    return matches;
  }
}

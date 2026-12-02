import { Match } from "@/domain/entities/Match";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";

export class SingleEliminationGenerator implements IFixtureGenerator {
  public generate(input: FixtureGenerationInput): Match[] {
    const participants = input.participants;
    if (participants.length < 2) {
      throw new ValidationError(
        "Se requieren al menos 2 participantes para generar eliminación directa."
      );
    }

    const phase = input.phases.find((p) => p.type === "PLAYOFF") ?? input.phases[0];
    const phaseName = phase?.name ?? "Eliminación Directa";

    let bracketSize = 2;
    while (bracketSize < participants.length) {
      bracketSize *= 2;
    }

    const seeded: Array<string | null> = participants.map((p) => p.id);
    while (seeded.length < bracketSize) {
      seeded.push(null);
    }

    const totalRounds = Math.log2(bracketSize);
    const rounds: Match[][] = [];

    const firstRound: Match[] = [];
    const firstRoundCount = bracketSize / 2;

    for (let i = 0; i < firstRoundCount; i++) {
      const homeId = seeded[i] ?? null;
      const awayId = seeded[bracketSize - 1 - i] ?? null;
      const isBye = homeId === null || awayId === null;

      firstRound.push(
        new Match({
          id: `${input.tournamentId}_ko_r1_m${i + 1}`,
          tournamentId: input.tournamentId,
          phaseName,
          round: 1,
          matchOrder: i + 1,
          seriesFormat: input.seriesFormat,
          matchLabel: this.getRoundLabel(1, totalRounds, i + 1),
          homeParticipantId: homeId,
          awayParticipantId: awayId,
          isKnockoutMatch: true,
          isBye,
        })
      );
    }
    rounds.push(firstRound);

    for (let round = 2; round <= totalRounds; round++) {
      const prevRound = rounds[round - 2]!;
      const currentRound: Match[] = [];
      for (let i = 0; i < prevRound.length; i += 2) {
        const left = prevRound[i]!;
        const right = prevRound[i + 1]!;
        const matchOrder = i / 2 + 1;
        const matchId = `${input.tournamentId}_ko_r${round}_m${matchOrder}`;

        left.nextWinnerMatchId = matchId;
        left.nextWinnerSlot = "home";
        right.nextWinnerMatchId = matchId;
        right.nextWinnerSlot = "away";

        const homeFromBye = left.isBye ? left.getWinnerId() : null;
        const awayFromBye = right.isBye ? right.getWinnerId() : null;

        currentRound.push(
          new Match({
            id: matchId,
            tournamentId: input.tournamentId,
            phaseName,
            round,
            matchOrder,
            seriesFormat: input.seriesFormat,
            matchLabel: this.getRoundLabel(round, totalRounds, matchOrder),
            homeParticipantId: homeFromBye,
            awayParticipantId: awayFromBye,
            isKnockoutMatch: true,
            isBye: false,
          })
        );
      }
      rounds.push(currentRound);
    }

    return rounds.flat();
  }

  private getRoundLabel(round: number, totalRounds: number, order: number): string {
    if (round === totalRounds) return "Final";
    if (round === totalRounds - 1) return `Semifinal ${order}`;
    if (round === totalRounds - 2) return `Cuartos ${order}`;
    return `Ronda ${round} · M${order}`;
  }
}

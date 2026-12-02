import { Match } from "@/domain/entities/Match";
import { Tournament } from "@/domain/entities/Tournament";
import { SeriesFormat } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";

export class SwissStageGenerator implements IFixtureGenerator {
  public generate(input: FixtureGenerationInput): Match[] {
    if (input.participants.length < 3) {
      throw new ValidationError("Se requieren al menos 3 participantes para el formato Suizo.");
    }
    const phase = input.phases.find((p) => p.type === "SWISS") ?? input.phases[0];
    const phaseName = phase?.name ?? "Fase Suiza";

    const ids = input.participants.map((p) => p.id);
    return this.pairIdsForRound({
      tournamentId: input.tournamentId,
      phaseName,
      round: 1,
      orderedIds: ids,
      previousPairs: new Set<string>(),
      seriesFormat: input.seriesFormat,
    });
  }

  public generateNextRound(tournament: Tournament): Match[] {
    const existing = tournament.getMatches();
    const maxRound = existing.reduce((acc, m) => Math.max(acc, m.round), 0);
    const nextRound = maxRound + 1;

    const wins = new Map<string, number>();
    const previousPairs = new Set<string>();

    for (const p of tournament.getParticipants()) {
      wins.set(p.id, 0);
    }

    for (const m of existing) {
      if (m.homeParticipantId && m.awayParticipantId) {
        const key = [m.homeParticipantId, m.awayParticipantId].sort().join("::");
        previousPairs.add(key);
      }
      if (m.isFinished()) {
        const w = m.getWinnerId();
        if (w) {
          wins.set(w, (wins.get(w) ?? 0) + 1);
        }
      }
    }

    const orderedIds = tournament
      .getParticipants()
      .map((p) => p.id)
      .sort((a, b) => (wins.get(b) ?? 0) - (wins.get(a) ?? 0));

    const phase = tournament.phases.find((p) => p.type === "SWISS") ?? tournament.phases[0];
    return this.pairIdsForRound({
      tournamentId: tournament.id,
      phaseName: phase?.name ?? "Fase Suiza",
      round: nextRound,
      orderedIds,
      previousPairs,
      seriesFormat: tournament.seriesFormat,
    });
  }

  private pairIdsForRound(params: {
    tournamentId: string;
    phaseName: string;
    round: number;
    orderedIds: string[];
    previousPairs: Set<string>;
    seriesFormat?: SeriesFormat;
  }): Match[] {
    const pool = [...params.orderedIds];
    const matches: Match[] = [];
    let order = 1;

    while (pool.length >= 2) {
      const home = pool.shift()!;
      let opponentIdx = pool.findIndex(
        (candidate) => !params.previousPairs.has([home, candidate].sort().join("::"))
      );
      if (opponentIdx === -1) {
        opponentIdx = 0;
      }
      const away = pool.splice(opponentIdx, 1)[0]!;
      matches.push(
        new Match({
          id: `${params.tournamentId}_swiss_r${params.round}_m${order}`,
          tournamentId: params.tournamentId,
          phaseName: params.phaseName,
          round: params.round,
          matchOrder: order,
          matchLabel: `Suizo R${params.round} · M${order}`,
          seriesFormat: params.seriesFormat,
          homeParticipantId: home,
          awayParticipantId: away,
          isKnockoutMatch: false,
        })
      );
      order += 1;
    }

    if (pool.length === 1) {
      const byeId = pool[0]!;
      matches.push(
        new Match({
          id: `${params.tournamentId}_swiss_r${params.round}_bye`,
          tournamentId: params.tournamentId,
          phaseName: params.phaseName,
          round: params.round,
          matchOrder: order,
          matchLabel: `Suizo R${params.round} · BYE`,
          seriesFormat: params.seriesFormat,
          homeParticipantId: byeId,
          awayParticipantId: null,
          isKnockoutMatch: false,
          isBye: true,
        })
      );
    }

    return matches;
  }
}

import { Match } from "@/domain/entities/Match";
import { Participant } from "@/domain/entities/Participant";
import { SeriesFormat } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";

export class RoundRobinGenerator implements IFixtureGenerator {
  public generate(input: FixtureGenerationInput): Match[] {
    const phase = input.phases.find((p) => p.type === "LEAGUE") ?? input.phases[0];
    const phaseName = phase?.name ?? "Liga";
    const doubleRound =
      phase?.doubleRoundRobin ?? input.seriesFormat === "HOME_AND_AWAY";

    return this.generateForGroup({
      tournamentId: input.tournamentId,
      participants: input.participants,
      phaseName,
      doubleRoundRobin: doubleRound,
      seriesFormat: input.seriesFormat,
    });
  }

  public generateForGroup(params: {
    tournamentId: string;
    participants: readonly Participant[];
    phaseName: string;
    groupName?: string;
    doubleRoundRobin?: boolean;
    idPrefix?: string;
    seriesFormat?: SeriesFormat;
  }): Match[] {
    const {
      tournamentId,
      participants,
      phaseName,
      groupName,
      doubleRoundRobin = false,
      seriesFormat,
    } = params;
    if (participants.length < 2) {
      throw new ValidationError("Se requieren al menos 2 participantes para generar una liga.");
    }

    const ids: Array<string | null> = participants.map((p) => p.id);
    if (ids.length % 2 !== 0) {
      ids.push(null);
    }

    const totalTeams = ids.length;
    const roundsPerLeg = totalTeams - 1;
    const matchesPerRound = totalTeams / 2;
    const matches: Match[] = [];
    const prefix = params.idPrefix ?? (groupName ? `grp_${groupName}` : "league");

    const rotating = [...ids];

    for (let round = 1; round <= roundsPerLeg; round++) {
      let order = 1;
      for (let idx = 0; idx < matchesPerRound; idx++) {
        const home = rotating[idx] ?? null;
        const away = rotating[totalTeams - 1 - idx] ?? null;
        if (!home || !away) continue;

        matches.push(
          new Match({
            id: `${tournamentId}_${prefix}_r${round}_m${idx + 1}`,
            tournamentId,
            phaseName,
            round,
            groupName,
            matchOrder: order++,
            seriesFormat,
            homeParticipantId: round % 2 === 0 && idx === 0 ? away : home,
            awayParticipantId: round % 2 === 0 && idx === 0 ? home : away,
            isKnockoutMatch: false,
          })
        );
      }

      const fixed = rotating[0] ?? null;
      const tail = rotating.slice(1);
      const last = tail.pop() ?? null;
      rotating.splice(0, rotating.length, fixed, last, ...tail);
    }

    if (doubleRoundRobin) {
      const firstLegCount = matches.length;
      for (let i = 0; i < firstLegCount; i++) {
        const m = matches[i]!;
        matches.push(
          new Match({
            id: `${m.id}_ret`,
            tournamentId,
            phaseName,
            round: m.round + roundsPerLeg,
            groupName,
            matchOrder: m.matchOrder,
            seriesFormat,
            homeParticipantId: m.awayParticipantId,
            awayParticipantId: m.homeParticipantId,
            isKnockoutMatch: false,
          })
        );
      }
    }

    return matches;
  }
}

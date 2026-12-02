import { Match } from "@/domain/entities/Match";
import { Participant } from "@/domain/entities/Participant";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";
import { RoundRobinGenerator } from "./RoundRobinGenerator";

export class GroupStagePlayoffsGenerator implements IFixtureGenerator {
  private readonly roundRobin = new RoundRobinGenerator();

  public generate(input: FixtureGenerationInput): Match[] {
    const groupPhase = input.phases.find((p) => p.type === "GROUP");
    const playoffPhase = input.phases.find((p) => p.type === "PLAYOFF");

    const groupCount = groupPhase?.groupCount ?? 2;
    const qualifiersPerGroup = groupPhase?.qualifiersPerGroup ?? 2;

    if (input.participants.length < groupCount * 2) {
      throw new ValidationError(
        `Se requieren al menos ${groupCount * 2} participantes para ${groupCount} grupos.`
      );
    }

    const groups: Participant[][] = Array.from({ length: groupCount }, () => []);
    input.participants.forEach((participant, index) => {
      groups[index % groupCount]!.push(participant);
    });

    const matches: Match[] = [];
    groups.forEach((groupParticipants, idx) => {
      const groupName = `Grupo ${String.fromCharCode(65 + idx)}`;
      const groupMatches = this.roundRobin.generateForGroup({
        tournamentId: input.tournamentId,
        participants: groupParticipants,
        phaseName: groupPhase?.name ?? "Fase de Grupos",
        groupName,
        doubleRoundRobin:
          groupPhase?.doubleRoundRobin ?? input.seriesFormat === "HOME_AND_AWAY",
        idPrefix: `g${idx + 1}`,
        seriesFormat: input.seriesFormat,
      });
      matches.push(...groupMatches);
    });

    const totalQualifiers = groupCount * qualifiersPerGroup;
    if (playoffPhase && totalQualifiers >= 2) {
      let bracketSize = 2;
      while (bracketSize < totalQualifiers) {
        bracketSize *= 2;
      }
      const totalRounds = Math.log2(bracketSize);
      const poRounds: Match[][] = [];
      let matchesInRound = bracketSize / 2;

      for (let round = 1; round <= totalRounds; round++) {
        const roundMatches: Match[] = [];
        for (let m = 1; m <= matchesInRound; m++) {
          const match = new Match({
            id: `${input.tournamentId}_po_r${round}_m${m}`,
            tournamentId: input.tournamentId,
            phaseName: playoffPhase.name,
            round: round + 100,
            matchOrder: m,
            matchLabel:
              round === totalRounds
                ? "Final"
                : round === totalRounds - 1
                  ? `Semifinal ${m}`
                  : `Playoff R${round} · M${m}`,
            seriesFormat: input.seriesFormat,
            homeParticipantId: null,
            awayParticipantId: null,
            isKnockoutMatch: true,
            isBye: false,
          });
          roundMatches.push(match);
        }
        if (round > 1) {
          const prev = poRounds[round - 2]!;
          for (let i = 0; i < prev.length; i++) {
            const nextMatch = roundMatches[Math.floor(i / 2)]!;
            prev[i]!.nextWinnerMatchId = nextMatch.id;
            prev[i]!.nextWinnerSlot = i % 2 === 0 ? "home" : "away";
          }
        }
        poRounds.push(roundMatches);
        matchesInRound /= 2;
      }
      matches.push(...poRounds.flat());
    }

    return matches;
  }
}

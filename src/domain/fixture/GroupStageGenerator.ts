import { Match } from "@/domain/entities/Match";
import { Participant } from "@/domain/entities/Participant";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";
import { RoundRobinGenerator } from "./RoundRobinGenerator";

export class GroupStageGenerator implements IFixtureGenerator {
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
        doubleRoundRobin: groupPhase?.doubleRoundRobin ?? false,
        idPrefix: `g${idx + 1}`,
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
      let matchesInRound = bracketSize / 2;
      for (let round = 1; round <= totalRounds; round++) {
        for (let m = 1; m <= matchesInRound; m++) {
          matches.push(
            new Match({
              id: `${input.tournamentId}_po_r${round}_m${m}`,
              tournamentId: input.tournamentId,
              phaseName: playoffPhase.name,
              round: round + 100,
              homeParticipantId: null,
              awayParticipantId: null,
              isKnockoutMatch: true,
              isBye: false,
            })
          );
        }
        matchesInRound /= 2;
      }
    }

    return matches;
  }
}

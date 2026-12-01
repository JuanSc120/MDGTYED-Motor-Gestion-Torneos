import { Match } from "@/domain/entities/Match";
import { ValidationError } from "@/domain/errors/DomainError";
import { FixtureGenerationInput, IFixtureGenerator } from "./IFixtureGenerator";

export class DoubleEliminationGenerator implements IFixtureGenerator {
  public generate(input: FixtureGenerationInput): Match[] {
    const participants = input.participants;
    if (participants.length < 2) {
      throw new ValidationError(
        "Se requieren al menos 2 participantes para generar doble eliminación."
      );
    }

    // Para 2 participantes, generamos una serie directa + Grand Final
    let bracketSize = 4;
    if (participants.length === 2) {
      const ubMatch = new Match({
        id: `${input.tournamentId}_ub_r1_m1`,
        tournamentId: input.tournamentId,
        phaseName: "Upper Bracket",
        round: 1,
        matchOrder: 1,
        bracketSide: "UPPER",
        matchLabel: "Upper Final",
        seriesFormat: input.seriesFormat,
        homeParticipantId: participants[0]!.id,
        awayParticipantId: participants[1]!.id,
        isKnockoutMatch: true,
        nextWinnerMatchId: `${input.tournamentId}_gf_m1`,
        nextWinnerSlot: "home",
      });
      const gfMatch = new Match({
        id: `${input.tournamentId}_gf_m1`,
        tournamentId: input.tournamentId,
        phaseName: "Grand Final",
        round: 2,
        matchOrder: 1,
        bracketSide: "GRAND_FINAL",
        matchLabel: "Grand Final",
        seriesFormat: input.seriesFormat,
        homeParticipantId: null,
        awayParticipantId: null,
        isKnockoutMatch: true,
      });
      return [ubMatch, gfMatch];
    }

    while (bracketSize < participants.length) {
      bracketSize *= 2;
    }

    const seeded: Array<string | null> = participants.map((p) => p.id);
    while (seeded.length < bracketSize) {
      seeded.push(null);
    }

    const totalUbRounds = Math.log2(bracketSize);
    const ubRounds: Match[][] = [];

    // 1. Upper Bracket Round 1
    const ubR1: Match[] = [];
    for (let i = 0; i < bracketSize / 2; i++) {
      const homeId = seeded[i] ?? null;
      const awayId = seeded[bracketSize - 1 - i] ?? null;
      const isBye = homeId === null || awayId === null;
      ubR1.push(
        new Match({
          id: `${input.tournamentId}_ub_r1_m${i + 1}`,
          tournamentId: input.tournamentId,
          phaseName: "Upper Bracket",
          round: 1,
          matchOrder: i + 1,
          bracketSide: "UPPER",
          matchLabel: this.getUpperLabel(1, totalUbRounds, i + 1),
          seriesFormat: input.seriesFormat,
          homeParticipantId: homeId,
          awayParticipantId: awayId,
          isKnockoutMatch: true,
          isBye,
        })
      );
    }
    ubRounds.push(ubR1);

    // 2. Remaining Upper Bracket Rounds
    for (let ubR = 2; ubR <= totalUbRounds; ubR++) {
      const prevUb = ubRounds[ubR - 2]!;
      const currUb: Match[] = [];
      for (let i = 0; i < prevUb.length; i += 2) {
        const left = prevUb[i]!;
        const right = prevUb[i + 1]!;
        const order = i / 2 + 1;
        const matchId = `${input.tournamentId}_ub_r${ubR}_m${order}`;

        left.nextWinnerMatchId = matchId;
        left.nextWinnerSlot = "home";
        right.nextWinnerMatchId = matchId;
        right.nextWinnerSlot = "away";

        currUb.push(
          new Match({
            id: matchId,
            tournamentId: input.tournamentId,
            phaseName: "Upper Bracket",
            round: ubR,
            matchOrder: order,
            bracketSide: "UPPER",
            matchLabel: this.getUpperLabel(ubR, totalUbRounds, order),
            seriesFormat: input.seriesFormat,
            homeParticipantId: left.isBye ? left.getWinnerId() : null,
            awayParticipantId: right.isBye ? right.getWinnerId() : null,
            isKnockoutMatch: true,
          })
        );
      }
      ubRounds.push(currUb);
    }

    // 3. Lower Bracket
    const lbRounds: Match[][] = [];
    const totalLbRounds = 2 * (totalUbRounds - 1);

    // LB Round 1: receives losers of UB R1
    const lbR1Count = bracketSize / 4;
    const lbR1: Match[] = [];
    for (let i = 0; i < lbR1Count; i++) {
      const ubA = ubR1[i * 2]!;
      const ubB = ubR1[i * 2 + 1]!;
      const lbMatchId = `${input.tournamentId}_lb_r1_m${i + 1}`;

      ubA.nextLoserMatchId = lbMatchId;
      ubA.nextLoserSlot = "home";
      ubB.nextLoserMatchId = lbMatchId;
      ubB.nextLoserSlot = "away";

      lbR1.push(
        new Match({
          id: lbMatchId,
          tournamentId: input.tournamentId,
          phaseName: "Lower Bracket",
          round: 1,
          matchOrder: i + 1,
          bracketSide: "LOWER",
          matchLabel: this.getLowerLabel(1, totalLbRounds, i + 1),
          seriesFormat: input.seriesFormat,
          homeParticipantId: null,
          awayParticipantId: null,
          isKnockoutMatch: true,
          isBye: ubA.isBye && ubB.isBye,
        })
      );
    }
    lbRounds.push(lbR1);

    let prevLb = lbR1;
    for (let ubR = 2; ubR <= totalUbRounds; ubR++) {
      const ubRoundMatches = ubRounds[ubR - 1]!;
      const dropRoundNum = 2 * (ubR - 1);
      const dropMatches: Match[] = [];

      for (let j = 0; j < prevLb.length; j++) {
        const lbPrevMatch = prevLb[j]!;
        const ubLoserIdx = ubR % 2 === 0 ? ubRoundMatches.length - 1 - j : j;
        const ubSourceMatch = ubRoundMatches[ubLoserIdx]!;
        const dropId = `${input.tournamentId}_lb_r${dropRoundNum}_m${j + 1}`;

        lbPrevMatch.nextWinnerMatchId = dropId;
        lbPrevMatch.nextWinnerSlot = "home";
        ubSourceMatch.nextLoserMatchId = dropId;
        ubSourceMatch.nextLoserSlot = "away";

        dropMatches.push(
          new Match({
            id: dropId,
            tournamentId: input.tournamentId,
            phaseName: "Lower Bracket",
            round: dropRoundNum,
            matchOrder: j + 1,
            bracketSide: "LOWER",
            matchLabel: this.getLowerLabel(dropRoundNum, totalLbRounds, j + 1),
            seriesFormat: input.seriesFormat,
            homeParticipantId: null,
            awayParticipantId: null,
            isKnockoutMatch: true,
          })
        );
      }
      lbRounds.push(dropMatches);

      if (dropMatches.length > 1) {
        const consRoundNum = dropRoundNum + 1;
        const consMatches: Match[] = [];
        for (let j = 0; j < dropMatches.length; j += 2) {
          const left = dropMatches[j]!;
          const right = dropMatches[j + 1]!;
          const order = j / 2 + 1;
          const consId = `${input.tournamentId}_lb_r${consRoundNum}_m${order}`;

          left.nextWinnerMatchId = consId;
          left.nextWinnerSlot = "home";
          right.nextWinnerMatchId = consId;
          right.nextWinnerSlot = "away";

          consMatches.push(
            new Match({
              id: consId,
              tournamentId: input.tournamentId,
              phaseName: "Lower Bracket",
              round: consRoundNum,
              matchOrder: order,
              bracketSide: "LOWER",
              matchLabel: this.getLowerLabel(consRoundNum, totalLbRounds, order),
              seriesFormat: input.seriesFormat,
              homeParticipantId: null,
              awayParticipantId: null,
              isKnockoutMatch: true,
            })
          );
        }
        lbRounds.push(consMatches);
        prevLb = consMatches;
      } else {
        prevLb = dropMatches;
      }
    }

    // 4. Grand Final
    const ubFinal = ubRounds[ubRounds.length - 1]![0]!;
    const lbFinal = prevLb[0]!;
    const grandFinal = new Match({
      id: `${input.tournamentId}_gf_m1`,
      tournamentId: input.tournamentId,
      phaseName: "Grand Final",
      round: totalUbRounds + 1,
      matchOrder: 1,
      bracketSide: "GRAND_FINAL",
      matchLabel: "Grand Final",
      seriesFormat: input.seriesFormat,
      homeParticipantId: null,
      awayParticipantId: null,
      isKnockoutMatch: true,
    });

    ubFinal.nextWinnerMatchId = grandFinal.id;
    ubFinal.nextWinnerSlot = "home";
    lbFinal.nextWinnerMatchId = grandFinal.id;
    lbFinal.nextWinnerSlot = "away";

    return [...ubRounds.flat(), ...lbRounds.flat(), grandFinal];
  }

  private getUpperLabel(round: number, totalUbRounds: number, order: number): string {
    if (round === totalUbRounds) return "Upper Final";
    if (round === totalUbRounds - 1) return `Upper Semifinal ${order}`;
    if (round === totalUbRounds - 2) return `Upper Quarterfinal ${order}`;
    return `Upper R${round} · M${order}`;
  }

  private getLowerLabel(round: number, totalLbRounds: number, order: number): string {
    if (round === totalLbRounds) return "Lower Final";
    if (round === totalLbRounds - 1) return `Lower Semifinal ${order}`;
    return `Lower R${round} · M${order}`;
  }
}

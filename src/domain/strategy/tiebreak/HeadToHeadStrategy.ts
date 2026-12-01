import { TieBreakStrategyKey } from "@/domain/entities/types";
import { ITieBreakStrategy, StandingEntry, TieBreakContext } from "./ITieBreakStrategy";

interface MiniStats {
  points: number;
  goalDifference: number;
  goalsFor: number;
  matchesPlayed: number;
}

export class HeadToHeadStrategy implements ITieBreakStrategy {
  public readonly key: TieBreakStrategyKey = "HEAD_TO_HEAD";
  public readonly label = "Enfrentamiento directo";

  public compare(a: StandingEntry, b: StandingEntry, context: TieBreakContext): number {
    const group = new Set(context.tiedParticipantIds);
    group.add(a.participantId);
    group.add(b.participantId);

    const stats = new Map<string, MiniStats>();
    for (const id of group) {
      stats.set(id, { points: 0, goalDifference: 0, goalsFor: 0, matchesPlayed: 0 });
    }

    for (const match of context.officialMatches) {
      if (match.isBye || !match.isFinished()) continue;
      const homeId = match.homeParticipantId;
      const awayId = match.awayParticipantId;
      if (!homeId || !awayId) continue;
      if (!group.has(homeId) || !group.has(awayId)) continue;

      const score = match.getScore();
      if (!score.isOfficial) continue;

      const pts = context.scoringStrategy.calculateMatchPoints(match);
      const homeStats = stats.get(homeId)!;
      const awayStats = stats.get(awayId)!;

      homeStats.matchesPlayed += 1;
      homeStats.points += pts.homePoints;
      homeStats.goalsFor += score.home;
      homeStats.goalDifference += score.home - score.away;

      awayStats.matchesPlayed += 1;
      awayStats.points += pts.awayPoints;
      awayStats.goalsFor += score.away;
      awayStats.goalDifference += score.away - score.home;
    }

    const aStats = stats.get(a.participantId)!;
    const bStats = stats.get(b.participantId)!;

    if (aStats.matchesPlayed === 0 || bStats.matchesPlayed === 0) {
      return 0;
    }

    if (bStats.points !== aStats.points) {
      return bStats.points - aStats.points;
    }
    if (bStats.goalDifference !== aStats.goalDifference) {
      return bStats.goalDifference - aStats.goalDifference;
    }
    return bStats.goalsFor - aStats.goalsFor;
  }
}

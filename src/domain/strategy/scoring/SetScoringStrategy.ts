import { Match } from "@/domain/entities/Match";
import { ScoringStrategyKey, SportModality } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { IScoringStrategy, MatchPointsResult } from "./IScoringStrategy";

export class SetScoringStrategy implements IScoringStrategy {
  public readonly key: ScoringStrategyKey = "SETS_3_2_1_0";
  public readonly label = "Sets (3-0/3-1: 3-0 pts, Tie-break: 2-1 pts)";
  public readonly supportedModalities: readonly SportModality[] = ["SETS"];

  constructor(
    private readonly cleanWinPoints = 3,
    private readonly tieBreakWinPoints = 2,
    private readonly tieBreakLossPoints = 1,
    private readonly cleanLossPoints = 0
  ) {}

  public calculateMatchPoints(match: Match): MatchPointsResult {
    if (!match.isFinished() || match.isBye) {
      throw new ValidationError("Solo se calculan puntos sobre partidos oficiales finalizados.");
    }
    const { home, away, sets, isOfficial } = match.getScore();
    if (!isOfficial) {
      throw new ValidationError("El marcador no ha sido confirmado como oficial.");
    }
    let homeSets = home;
    let awaySets = away;
    if (sets && sets.length > 0) {
      homeSets = sets.filter((s) => s.home > s.away).length;
      awaySets = sets.filter((s) => s.away > s.home).length;
    }
    if (homeSets === awaySets) {
      throw new ValidationError("Un partido por sets no puede terminar empatado.");
    }
    const loserSets = Math.min(homeSets, awaySets);
    const winnerSets = Math.max(homeSets, awaySets);
    const isTieBreak = winnerSets - loserSets === 1;

    const winnerPoints = isTieBreak ? this.tieBreakWinPoints : this.cleanWinPoints;
    const loserPoints = isTieBreak ? this.tieBreakLossPoints : this.cleanLossPoints;

    return homeSets > awaySets
      ? { homePoints: winnerPoints, awayPoints: loserPoints }
      : { homePoints: loserPoints, awayPoints: winnerPoints };
  }
}

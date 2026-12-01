import { Match } from "@/domain/entities/Match";
import { ScoringStrategyKey, SportModality } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { IScoringStrategy, MatchPointsResult } from "./IScoringStrategy";

export class BasketballScoringStrategy implements IScoringStrategy {
  public readonly key: ScoringStrategyKey = "BASKETBALL_2_1";
  public readonly label: string;
  public readonly supportedModalities: readonly SportModality[] = ["BASKETBALL"];

  constructor(
    private readonly winPoints = 2,
    private readonly lossPoints = 1
  ) {
    this.label = `Baloncesto FIBA (${winPoints}-${lossPoints})`;
  }

  public calculateMatchPoints(match: Match): MatchPointsResult {
    if (!match.isFinished() || match.isBye) {
      throw new ValidationError("Solo se calculan puntos sobre partidos oficiales finalizados.");
    }
    const { home, away, isOfficial } = match.getScore();
    if (!isOfficial) {
      throw new ValidationError("El marcador no ha sido confirmado como oficial.");
    }
    if (home === away) {
      throw new ValidationError("Un partido oficial de baloncesto no puede terminar empatado.");
    }
    return home > away
      ? { homePoints: this.winPoints, awayPoints: this.lossPoints }
      : { homePoints: this.lossPoints, awayPoints: this.winPoints };
  }
}

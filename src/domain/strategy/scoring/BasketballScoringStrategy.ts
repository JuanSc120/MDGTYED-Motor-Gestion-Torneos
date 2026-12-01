import { Match } from "@/domain/entities/Match";
import { DisciplineId, ScoringStrategyKey, SportModality } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { IScoringStrategy, MatchPointsResult } from "./IScoringStrategy";

export class BasketballScoringStrategy implements IScoringStrategy {
  public readonly key: ScoringStrategyKey = "BASKETBALL_2_1";
  public readonly label: string;
  public readonly description: string;
  public readonly allowsDraw = false;
  public readonly supportedModalities: readonly SportModality[] = ["BASKETBALL"];
  public readonly supportedDisciplines: readonly DisciplineId[] = ["BASKETBALL"];

  constructor(
    private readonly winPoints = 2,
    private readonly lossPoints = 1,
    private readonly forfeitPoints = 0
  ) {
    this.label = `Baloncesto FIBA (${winPoints}-${lossPoints}-${forfeitPoints})`;
    this.description = `Victoria: ${winPoints} pts · Derrota: ${lossPoints} pt · No presentación: ${forfeitPoints} pts`;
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

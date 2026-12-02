import { Match } from "@/domain/entities/Match";
import { DisciplineId, ScoringStrategyKey, SportModality } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { IScoringStrategy, MatchPointsResult } from "./IScoringStrategy";

export class FootballScoringStrategy implements IScoringStrategy {
  public readonly key: ScoringStrategyKey;
  public readonly label: string;
  public readonly description: string;
  public readonly allowsDraw = true;
  public readonly supportedModalities: readonly SportModality[] = ["FOOTBALL"];
  public readonly supportedDisciplines: readonly DisciplineId[] = [
    "FOOTBALL",
    "EA_FC",
    "CUSTOM_ESPORT",
  ];

  constructor(
    private readonly winPoints = 3,
    private readonly drawPoints = 1,
    private readonly lossPoints = 0,
    key: ScoringStrategyKey = "FOOTBALL_3_1_0"
  ) {
    this.key = key;
    this.label = `Fútbol (${winPoints}-${drawPoints}-${lossPoints})`;
    this.description = `Victoria: ${winPoints} pts · Empate: ${drawPoints} pt(s) · Derrota: ${lossPoints} pts`;
  }

  public calculateMatchPoints(match: Match): MatchPointsResult {
    if (!match.isFinished() || match.isBye) {
      throw new ValidationError("Solo se calculan puntos sobre partidos oficiales finalizados.");
    }
    const { home, away, isOfficial } = match.getScore();
    if (!isOfficial) {
      throw new ValidationError("El marcador no ha sido confirmado como oficial.");
    }
    if (home > away) {
      return { homePoints: this.winPoints, awayPoints: this.lossPoints };
    }
    if (away > home) {
      return { homePoints: this.lossPoints, awayPoints: this.winPoints };
    }
    return { homePoints: this.drawPoints, awayPoints: this.drawPoints };
  }
}

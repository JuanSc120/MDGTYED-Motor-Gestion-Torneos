import { Match } from "@/domain/entities/Match";
import { DisciplineId, ScoringStrategyKey, SportModality } from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { IScoringStrategy, MatchPointsResult } from "./IScoringStrategy";

export type EsportsScoringMode = "SERIES_WIN" | "MAP_SPLIT";

export class EsportsSeriesScoringStrategy implements IScoringStrategy {
  public readonly key: ScoringStrategyKey;
  public readonly label: string;
  public readonly description: string;
  public readonly allowsDraw = false;
  public readonly supportedModalities: readonly SportModality[] = ["SETS", "FOOTBALL"];
  public readonly supportedDisciplines: readonly DisciplineId[] = [
    "VALORANT",
    "LOL",
    "CS2",
    "EA_FC",
    "DOTA2",
    "ROCKET_LEAGUE",
    "CUSTOM_ESPORT",
  ];

  constructor(
    private readonly mode: EsportsScoringMode = "SERIES_WIN",
    private readonly winPoints = 3,
    private readonly narrowWinPoints = 2,
    private readonly narrowLossPoints = 1,
    private readonly lossPoints = 0
  ) {
    if (mode === "MAP_SPLIT") {
      this.key = "ESPORTS_MAP_SPLIT";
      this.label = "Esports por Mapas (3-0 / 2-1 / 1-2 / 0-3)";
      this.description =
        "Victoria limpia (2-0/3-0): 3 pts · Victoria cerrada (2-1/3-2): 2 pts · Derrota cerrada: 1 pt · Derrota limpia: 0 pts";
    } else {
      this.key = "ESPORTS_SERIES_3_0";
      this.label = `Esports Serie Ganada (${winPoints}-${lossPoints})`;
      this.description = `Serie ganada (Bo1/Bo3/Bo5): ${winPoints} pts · Serie perdida: ${lossPoints} pts`;
    }
  }

  public calculateMatchPoints(match: Match): MatchPointsResult {
    if (!match.isFinished() || match.isBye) {
      throw new ValidationError("Solo se calculan puntos sobre series oficiales finalizadas.");
    }
    const { home, away, isOfficial } = match.getScore();
    if (!isOfficial) {
      throw new ValidationError("El marcador de la serie no ha sido confirmado como oficial.");
    }
    if (home === away) {
      throw new ValidationError("Una serie competitiva de Esports no puede terminar empatada.");
    }

    if (this.mode === "SERIES_WIN") {
      return home > away
        ? { homePoints: this.winPoints, awayPoints: this.lossPoints }
        : { homePoints: this.lossPoints, awayPoints: this.winPoints };
    }

    const loserMaps = Math.min(home, away);
    const isNarrow = loserMaps > 0;
    const winnerPts = isNarrow ? this.narrowWinPoints : this.winPoints;
    const loserPts = isNarrow ? this.narrowLossPoints : this.lossPoints;

    return home > away
      ? { homePoints: winnerPts, awayPoints: loserPts }
      : { homePoints: loserPts, awayPoints: winnerPts };
  }
}

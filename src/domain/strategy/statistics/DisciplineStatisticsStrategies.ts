import { Tournament } from "@/domain/entities/Tournament";
import { StatisticsStrategyKey } from "@/domain/entities/types";
import { DisciplineStatisticsBundle, IStatisticsStrategy } from "./IStatisticsStrategy";
import { PlayerStatisticsStrategy } from "./PlayerStatisticsStrategy";
import { TeamStatisticsStrategy } from "./TeamStatisticsStrategy";

abstract class BaseDisciplineStatisticsStrategy
  implements IStatisticsStrategy<DisciplineStatisticsBundle>
{
  public abstract readonly key: StatisticsStrategyKey;
  public abstract readonly name: string;

  private readonly teamStrategy = new TeamStatisticsStrategy();
  private readonly playerStrategy = new PlayerStatisticsStrategy();

  public calculate(tournament: Tournament): DisciplineStatisticsBundle[] {
    return [
      {
        strategyKey: this.key,
        teams: this.teamStrategy.calculate(tournament),
        players: this.playerStrategy.calculate(tournament),
      },
    ];
  }
}

export class FootballStatisticsStrategy extends BaseDisciplineStatisticsStrategy {
  public readonly key: StatisticsStrategyKey = "FOOTBALL_STATS";
  public readonly name = "Estadísticas Fútbol (Goles, Asistencias, Tarjetas, Valla Invicta)";
}

export class BasketballStatisticsStrategy extends BaseDisciplineStatisticsStrategy {
  public readonly key: StatisticsStrategyKey = "BASKETBALL_STATS";
  public readonly name = "Estadísticas Baloncesto (Puntos 2/3/TL, Rebotes, Asistencias, Faltas)";
}

export class SetsStatisticsStrategy extends BaseDisciplineStatisticsStrategy {
  public readonly key: StatisticsStrategyKey = "SETS_STATS";
  public readonly name = "Estadísticas Voleibol / Sets (Sets, Aces, Bloqueos)";
}

export class EsportsStatisticsStrategy extends BaseDisciplineStatisticsStrategy {
  public readonly key: StatisticsStrategyKey = "ESPORTS_STATS";
  public readonly name = "Estadísticas Esports (Mapas, Rondas, Kills/Deaths/Assists y KDA)";
}

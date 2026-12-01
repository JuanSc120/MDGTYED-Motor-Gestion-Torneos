import { ValidationError } from "@/domain/errors/DomainError";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  DisciplineId,
  ScoringStrategyKey,
  SeriesFormat,
  SportModality,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  getBestOfCount,
  modalityToDisciplineId,
} from "./types";

export interface TournamentRulesProps {
  disciplineId?: DisciplineId;
  category?: DisciplineCategory;
  modality?: SportModality;
  seriesFormat?: SeriesFormat;
  scoringStrategyKey: ScoringStrategyKey;
  tieBreakOrder: TieBreakStrategyKey[];
  statisticsStrategyKey?: StatisticsStrategyKey;
  version?: number;
  bestOfSets?: number;
}

export class TournamentRules {
  public readonly disciplineId: DisciplineId;
  public readonly category: DisciplineCategory;
  public readonly modality: SportModality;
  public readonly seriesFormat: SeriesFormat;
  public readonly scoringStrategyKey: ScoringStrategyKey;
  public readonly tieBreakOrder: readonly TieBreakStrategyKey[];
  public readonly statisticsStrategyKey: StatisticsStrategyKey;
  public readonly version: number;
  public readonly allowsDraw: boolean;
  public readonly allowsHalftime: boolean;
  public readonly bestOfSets: number;

  constructor(props: TournamentRulesProps) {
    const resolvedDiscipline: DisciplineId =
      props.disciplineId ?? (props.modality ? modalityToDisciplineId(props.modality) : "FOOTBALL");
    const meta = DISCIPLINE_CATALOG[resolvedDiscipline];

    if (!meta.allowedScoringKeys.includes(props.scoringStrategyKey)) {
      throw new ValidationError(
        `La estrategia de puntuación ${props.scoringStrategyKey} es incompatible con la disciplina ${meta.name}.`
      );
    }
    if (props.tieBreakOrder.length === 0) {
      throw new ValidationError("Debe configurarse al menos un criterio de desempate.");
    }

    const seriesFormat = props.seriesFormat ?? meta.defaultSeriesFormat;

    this.disciplineId = resolvedDiscipline;
    this.category = props.category ?? meta.category;
    this.modality = meta.legacyModality;
    this.seriesFormat = seriesFormat;
    this.scoringStrategyKey = props.scoringStrategyKey;
    this.tieBreakOrder = [...props.tieBreakOrder];
    this.statisticsStrategyKey = props.statisticsStrategyKey ?? meta.defaultStatisticsKey;
    this.version = props.version ?? 1;
    this.allowsDraw =
      meta.allowsDraw &&
      (props.scoringStrategyKey === "FOOTBALL_3_1_0" ||
        props.scoringStrategyKey === "FOOTBALL_2_1_0");
    this.allowsHalftime = meta.allowsHalftime;
    this.bestOfSets = props.bestOfSets ?? getBestOfCount(seriesFormat);
  }

  public withUpdatedStrategies(params: {
    scoringStrategyKey?: ScoringStrategyKey;
    tieBreakOrder?: TieBreakStrategyKey[];
    statisticsStrategyKey?: StatisticsStrategyKey;
  }): TournamentRules {
    return new TournamentRules({
      disciplineId: this.disciplineId,
      category: this.category,
      seriesFormat: this.seriesFormat,
      scoringStrategyKey: params.scoringStrategyKey ?? this.scoringStrategyKey,
      tieBreakOrder: params.tieBreakOrder ? [...params.tieBreakOrder] : [...this.tieBreakOrder],
      statisticsStrategyKey: params.statisticsStrategyKey ?? this.statisticsStrategyKey,
      version: this.version + 1,
      bestOfSets: this.bestOfSets,
    });
  }
}

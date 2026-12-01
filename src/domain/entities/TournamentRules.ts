import { ValidationError } from "@/domain/errors/DomainError";
import {
  MODALITY_ALLOWED_SCORING,
  ScoringStrategyKey,
  SportModality,
  TieBreakStrategyKey,
} from "./types";

export interface TournamentRulesProps {
  modality: SportModality;
  scoringStrategyKey: ScoringStrategyKey;
  tieBreakOrder: TieBreakStrategyKey[];
  version?: number;
  bestOfSets?: number;
}

export class TournamentRules {
  public readonly modality: SportModality;
  public readonly scoringStrategyKey: ScoringStrategyKey;
  public readonly tieBreakOrder: readonly TieBreakStrategyKey[];
  public readonly version: number;
  public readonly allowsDraw: boolean;
  public readonly allowsHalftime: boolean;
  public readonly bestOfSets: number;

  constructor(props: TournamentRulesProps) {
    const allowedScoring = MODALITY_ALLOWED_SCORING[props.modality];
    if (!allowedScoring.includes(props.scoringStrategyKey)) {
      throw new ValidationError(
        `La estrategia de puntuación ${props.scoringStrategyKey} es incompatible con la modalidad ${props.modality}.`
      );
    }
    if (props.tieBreakOrder.length === 0) {
      throw new ValidationError("Debe configurarse al menos un criterio de desempate.");
    }

    this.modality = props.modality;
    this.scoringStrategyKey = props.scoringStrategyKey;
    this.tieBreakOrder = [...props.tieBreakOrder];
    this.version = props.version ?? 1;
    this.allowsDraw = props.modality === "FOOTBALL";
    this.allowsHalftime = props.modality === "FOOTBALL" || props.modality === "BASKETBALL";
    this.bestOfSets = props.bestOfSets ?? (props.modality === "SETS" ? 3 : 0);
  }

  public withUpdatedStrategies(params: {
    scoringStrategyKey?: ScoringStrategyKey;
    tieBreakOrder?: TieBreakStrategyKey[];
  }): TournamentRules {
    return new TournamentRules({
      modality: this.modality,
      scoringStrategyKey: params.scoringStrategyKey ?? this.scoringStrategyKey,
      tieBreakOrder: params.tieBreakOrder ? [...params.tieBreakOrder] : [...this.tieBreakOrder],
      version: this.version + 1,
      bestOfSets: this.bestOfSets,
    });
  }
}

import { Tournament } from "@/domain/entities/Tournament";
import { TournamentRules } from "@/domain/entities/TournamentRules";
import {
  ScoringStrategyKey,
  SportModality,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
} from "@/domain/entities/types";
import { DraftState } from "@/domain/state/tournament/DraftState";
import { ITournamentBuilder, TournamentBuildDraft } from "./ITournamentBuilder";
import { TournamentConfigValidator } from "./TournamentConfigValidator";

export class TournamentBuilder implements ITournamentBuilder {
  private draft: TournamentBuildDraft;
  private readonly validator: TournamentConfigValidator;

  constructor(validator = new TournamentConfigValidator()) {
    this.validator = validator;
    this.draft = this.createEmptyDraft();
  }

  public setId(id: string): this {
    this.draft.id = id.trim();
    return this;
  }

  public setName(name: string): this {
    this.draft.name = name;
    return this;
  }

  public setModality(modality: SportModality): this {
    this.draft.modality = modality;
    return this;
  }

  public setFormat(format: TournamentFormat): this {
    this.draft.format = format;
    return this;
  }

  public setCapacity(min: number, max: number): this {
    this.draft.minParticipants = min;
    this.draft.maxParticipants = max;
    return this;
  }

  public setPhases(phases: TournamentPhaseConfig[]): this {
    this.draft.phases = phases.map((p) => ({ ...p }));
    return this;
  }

  public setScoringStrategy(strategyKey: ScoringStrategyKey): this {
    this.draft.scoringStrategyKey = strategyKey;
    return this;
  }

  public setTieBreakOrder(criteria: TieBreakStrategyKey[]): this {
    this.draft.tieBreakOrder = [...criteria];
    return this;
  }

  public setBestOfSets(bestOfSets: number): this {
    this.draft.bestOfSets = bestOfSets;
    return this;
  }

  public setPublished(isPublished: boolean): this {
    this.draft.isPublished = isPublished;
    return this;
  }

  public reset(): this {
    this.draft = this.createEmptyDraft();
    return this;
  }

  public build(): Tournament {
    this.validator.assertValid(this.draft);

    const rules = new TournamentRules({
      modality: this.draft.modality!,
      scoringStrategyKey: this.draft.scoringStrategyKey!,
      tieBreakOrder: this.draft.tieBreakOrder,
      bestOfSets: this.draft.bestOfSets,
    });

    const tournament = new Tournament({
      id: this.draft.id || this.generateId(),
      name: this.draft.name!.trim(),
      modality: this.draft.modality!,
      format: this.draft.format!,
      capacity: {
        min: this.draft.minParticipants!,
        max: this.draft.maxParticipants!,
      },
      phases: this.draft.phases,
      rules,
      isPublished: this.draft.isPublished ?? false,
      initialState: new DraftState(),
    });

    return tournament;
  }

  private createEmptyDraft(): TournamentBuildDraft {
    return {
      phases: [],
      tieBreakOrder: [],
      isPublished: false,
    };
  }

  private generateId(): string {
    return `trn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
}

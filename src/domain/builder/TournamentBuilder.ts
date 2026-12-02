import { Participant } from "@/domain/entities/Participant";
import { Tournament } from "@/domain/entities/Tournament";
import { TournamentRules } from "@/domain/entities/TournamentRules";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  DisciplineId,
  DisciplineRuntimeConfig,
  LegacyTournamentFormat,
  ScoringStrategyKey,
  SeriesFormat,
  SportModality,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
  getBestOfCount,
  modalityToDisciplineId,
  normalizeTournamentFormat,
} from "@/domain/entities/types";
import { DraftState } from "@/domain/state/tournament/DraftState";
import { IScoringStrategy } from "@/domain/strategy/scoring/IScoringStrategy";
import { IStatisticsStrategy } from "@/domain/strategy/statistics/IStatisticsStrategy";
import { ITieBreakStrategy } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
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

  public setBasicInfo(name: string, organizer: string, isPublished: boolean): this {
    this.draft.name = name;
    this.draft.organizer = organizer;
    this.draft.isPublished = isPublished;
    return this;
  }

  public setDiscipline(category: DisciplineCategory, disciplineId: DisciplineId): this {
    this.draft.category = category;
    this.draft.disciplineId = disciplineId;
    const meta = DISCIPLINE_CATALOG[disciplineId];
    this.draft.modality = meta.legacyModality;
    if (!this.draft.seriesFormat) {
      this.draft.seriesFormat = meta.defaultSeriesFormat;
    }
    if (!this.draft.statisticsStrategyKey) {
      this.draft.statisticsStrategyKey = meta.defaultStatisticsKey;
    }
    return this;
  }

  public setFormat(
    format: TournamentFormat | LegacyTournamentFormat,
    seriesFormat?: SeriesFormat,
    maxParticipants?: number,
    groupsCount?: number
  ): this {
    const normalized = normalizeTournamentFormat(format);
    this.draft.format = normalized;

    if (seriesFormat) {
      this.draft.seriesFormat = seriesFormat;
      this.draft.bestOfSets = getBestOfCount(seriesFormat);
    }

    if (maxParticipants !== undefined) {
      this.draft.maxParticipants = maxParticipants;
      if (this.draft.minParticipants === undefined) {
        this.draft.minParticipants =
          normalized === "ROUND_ROBIN" || normalized === "SWISS_STAGE"
            ? Math.min(3, maxParticipants)
            : Math.min(2, maxParticipants);
      }
    }

    if (groupsCount !== undefined) {
      this.draft.groupsCount = groupsCount;
    }

    if (this.draft.phases.length === 0) {
      this.draft.phases = this.buildDefaultPhases(
        normalized,
        this.draft.seriesFormat ?? "SINGLE_MATCH",
        maxParticipants ?? 8,
        groupsCount
      );
    }

    return this;
  }

  public setScoringStrategy(strategy: IScoringStrategy | ScoringStrategyKey): this {
    this.draft.scoringStrategyKey = typeof strategy === "string" ? strategy : strategy.key;
    return this;
  }

  public setTieBreakStrategies(
    strategies: Array<ITieBreakStrategy | TieBreakStrategyKey>
  ): this {
    this.draft.tieBreakOrder = strategies.map((s) => (typeof s === "string" ? s : s.key));
    return this;
  }

  public setStatisticsStrategy(
    strategy: IStatisticsStrategy<unknown> | StatisticsStrategyKey
  ): this {
    this.draft.statisticsStrategyKey =
      typeof strategy === "string" ? strategy : (strategy.key ?? "FOOTBALL_STATS");
    return this;
  }

  public addInitialParticipants(participants: Participant[]): this {
    this.draft.initialParticipants.push(...participants);
    return this;
  }

  public setName(name: string): this {
    this.draft.name = name;
    return this;
  }

  public setModality(modality: SportModality): this {
    const disciplineId = modalityToDisciplineId(modality);
    this.draft.modality = modality;
    this.draft.disciplineId = disciplineId;
    this.draft.category = DISCIPLINE_CATALOG[disciplineId].category;
    return this;
  }

  public setCapacity(min: number, max: number): this {
    this.draft.minParticipants = min;
    this.draft.maxParticipants = max;
    return this;
  }

  public setPhases(phases: TournamentPhaseConfig[]): this {
    this.draft.phases = phases.map((p) => ({ ...p }));
    const groupPhase = phases.find((p) => p.type === "GROUP");
    if (groupPhase?.groupCount) {
      this.draft.groupsCount = groupPhase.groupCount;
    }
    return this;
  }

  public setTieBreakOrder(criteria: TieBreakStrategyKey[]): this {
    this.draft.tieBreakOrder = [...criteria];
    return this;
  }

  public setBestOfSets(bestOfSets: number): this {
    this.draft.bestOfSets = bestOfSets;
    if (bestOfSets === 5) {
      this.draft.seriesFormat = "BO5";
    } else if (bestOfSets === 3) {
      this.draft.seriesFormat = "BO3";
    } else if (bestOfSets === 1) {
      this.draft.seriesFormat = "BO1";
    }
    return this;
  }

  public setPublished(isPublished: boolean): this {
    this.draft.isPublished = isPublished;
    return this;
  }

  public setDisciplineConfig(config: DisciplineRuntimeConfig): this {
    this.draft.disciplineConfig = {
      ...config,
      mapPool: config.mapPool ? [...config.mapPool] : undefined,
    };
    return this;
  }

  public reset(): this {
    this.draft = this.createEmptyDraft();
    return this;
  }

  public build(): Tournament {
    this.validator.assertValid(this.draft);

    const disciplineId = this.draft.disciplineId!;
    const meta = DISCIPLINE_CATALOG[disciplineId];
    const seriesFormat = this.draft.seriesFormat ?? meta.defaultSeriesFormat;

    const rules = new TournamentRules({
      disciplineId,
      category: this.draft.category ?? meta.category,
      seriesFormat,
      scoringStrategyKey: this.draft.scoringStrategyKey!,
      tieBreakOrder: this.draft.tieBreakOrder,
      statisticsStrategyKey: this.draft.statisticsStrategyKey ?? meta.defaultStatisticsKey,
      bestOfSets: this.draft.bestOfSets ?? getBestOfCount(seriesFormat),
    });

    const tournament = new Tournament({
      id: this.draft.id || this.generateId(),
      name: this.draft.name!.trim(),
      organizer: this.draft.organizer?.trim() || "Organizador MDGTYED",
      category: this.draft.category ?? meta.category,
      disciplineId,
      format: this.draft.format!,
      seriesFormat,
      groupsCount: this.draft.groupsCount,
      capacity: {
        min: this.draft.minParticipants!,
        max: this.draft.maxParticipants!,
      },
      phases: this.draft.phases,
      rules,
      disciplineConfig: this.draft.disciplineConfig,
      isPublished: this.draft.isPublished ?? false,
      initialState: new DraftState(),
    });

    for (const participant of this.draft.initialParticipants) {
      tournament.addInternalParticipant(participant);
    }

    return tournament;
  }

  private buildDefaultPhases(
    format: TournamentFormat,
    seriesFormat: SeriesFormat,
    maxParticipants: number,
    groupsCount?: number
  ): TournamentPhaseConfig[] {
    const doubleRoundRobin = seriesFormat === "HOME_AND_AWAY";
    switch (format) {
      case "ROUND_ROBIN":
        return [{ id: "phase_rr", name: "Liga Regular", type: "LEAGUE", doubleRoundRobin }];
      case "SINGLE_ELIMINATION":
        return [{ id: "phase_se", name: "Eliminación Directa", type: "PLAYOFF" }];
      case "DOUBLE_ELIMINATION":
        return [
          {
            id: "phase_de",
            name: "Doble Eliminación (Upper / Lower)",
            type: "PLAYOFF",
          },
        ];
      case "SWISS_STAGE":
        return [
          {
            id: "phase_swiss",
            name: "Fase Suiza",
            type: "SWISS",
            swissRounds: Math.max(3, Math.ceil(Math.log2(Math.max(4, maxParticipants)))),
          },
        ];
      case "GROUPS_PLAYOFFS":
        return [
          {
            id: "phase_groups",
            name: "Fase de Grupos",
            type: "GROUP",
            groupCount: groupsCount ?? 2,
            qualifiersPerGroup: 2,
            doubleRoundRobin,
          },
          { id: "phase_playoffs", name: "Playoffs", type: "PLAYOFF" },
        ];
    }
  }

  private createEmptyDraft(): TournamentBuildDraft {
    return {
      phases: [],
      tieBreakOrder: [],
      isPublished: false,
      initialParticipants: [],
    };
  }

  private generateId(): string {
    return `trn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
}

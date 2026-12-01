import { Tournament } from "@/domain/entities/Tournament";
import {
  DISCIPLINE_CATALOG,
  ScoringStrategyKey,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  UserRole,
} from "@/domain/entities/types";
import { AuthorizationError, ValidationError } from "@/domain/errors/DomainError";
import { IScoringStrategy } from "@/domain/strategy/scoring/IScoringStrategy";
import { FootballScoringStrategy } from "@/domain/strategy/scoring/FootballScoringStrategy";
import { BasketballScoringStrategy } from "@/domain/strategy/scoring/BasketballScoringStrategy";
import { SetScoringStrategy } from "@/domain/strategy/scoring/SetScoringStrategy";
import { EsportsSeriesScoringStrategy } from "@/domain/strategy/scoring/EsportsSeriesScoringStrategy";
import {
  ITieBreakStrategy,
  StandingEntry,
} from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import { GoalDifferenceStrategy } from "@/domain/strategy/tiebreak/GoalDifferenceStrategy";
import { HeadToHeadStrategy } from "@/domain/strategy/tiebreak/HeadToHeadStrategy";
import { GoalsForStrategy } from "@/domain/strategy/tiebreak/GoalsForStrategy";
import { FairPlayStrategy } from "@/domain/strategy/tiebreak/FairPlayStrategy";
import { MapDifferentialStrategy } from "@/domain/strategy/tiebreak/MapDifferentialStrategy";
import { RoundDifferentialStrategy } from "@/domain/strategy/tiebreak/RoundDifferentialStrategy";
import { TeamStatisticsStrategy } from "@/domain/strategy/statistics/TeamStatisticsStrategy";
import { PlayerStatisticsStrategy } from "@/domain/strategy/statistics/PlayerStatisticsStrategy";
import {
  BasketballStatisticsStrategy,
  EsportsStatisticsStrategy,
  FootballStatisticsStrategy,
  SetsStatisticsStrategy,
} from "@/domain/strategy/statistics/DisciplineStatisticsStrategies";
import {
  DisciplineStatisticsBundle,
  IStatisticsStrategy,
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";

export class StrategyRegistry {
  private readonly scoringStrategies = new Map<ScoringStrategyKey, IScoringStrategy>();
  private readonly tieBreakStrategies = new Map<TieBreakStrategyKey, ITieBreakStrategy>();
  private readonly statisticsStrategies = new Map<
    StatisticsStrategyKey,
    IStatisticsStrategy<DisciplineStatisticsBundle>
  >();

  constructor() {
    this.registerScoring(new FootballScoringStrategy(3, 1, 0, "FOOTBALL_3_1_0"));
    this.registerScoring(new FootballScoringStrategy(2, 1, 0, "FOOTBALL_2_1_0"));
    this.registerScoring(new BasketballScoringStrategy(2, 1, 0));
    this.registerScoring(new SetScoringStrategy());
    this.registerScoring(new EsportsSeriesScoringStrategy("SERIES_WIN"));
    this.registerScoring(new EsportsSeriesScoringStrategy("MAP_SPLIT"));

    this.registerTieBreak(new GoalDifferenceStrategy());
    this.registerTieBreak(new HeadToHeadStrategy());
    this.registerTieBreak(new GoalsForStrategy());
    this.registerTieBreak(new FairPlayStrategy());
    this.registerTieBreak(new MapDifferentialStrategy());
    this.registerTieBreak(new RoundDifferentialStrategy());

    this.registerStatistics(new FootballStatisticsStrategy());
    this.registerStatistics(new BasketballStatisticsStrategy());
    this.registerStatistics(new SetsStatisticsStrategy());
    this.registerStatistics(new EsportsStatisticsStrategy());
  }

  public registerScoring(strategy: IScoringStrategy): void {
    this.scoringStrategies.set(strategy.key, strategy);
  }

  public registerTieBreak(strategy: ITieBreakStrategy): void {
    this.tieBreakStrategies.set(strategy.key, strategy);
  }

  public registerStatistics(strategy: IStatisticsStrategy<DisciplineStatisticsBundle>): void {
    if (strategy.key) {
      this.statisticsStrategies.set(strategy.key, strategy);
    }
  }

  public getScoringStrategy(key: ScoringStrategyKey): IScoringStrategy {
    const strategy = this.scoringStrategies.get(key);
    if (!strategy) {
      throw new ValidationError(`Estrategia de puntuación no registrada: ${key}`);
    }
    return strategy;
  }

  public getTieBreakStrategies(keys: readonly TieBreakStrategyKey[]): ITieBreakStrategy[] {
    return keys.map((key) => {
      const strategy = this.tieBreakStrategies.get(key);
      if (!strategy) {
        throw new ValidationError(`Estrategia de desempate no registrada: ${key}`);
      }
      return strategy;
    });
  }

  public getStatisticsStrategy(
    key: StatisticsStrategyKey
  ): IStatisticsStrategy<DisciplineStatisticsBundle> {
    const strategy = this.statisticsStrategies.get(key);
    if (!strategy) {
      throw new ValidationError(`Estrategia de estadísticas no registrada: ${key}`);
    }
    return strategy;
  }

  public listAllScoringStrategies(): IScoringStrategy[] {
    return Array.from(this.scoringStrategies.values());
  }

  public listAllTieBreakStrategies(): ITieBreakStrategy[] {
    return Array.from(this.tieBreakStrategies.values());
  }
}

export class StandingsEngine {
  private readonly teamStatsStrategy = new TeamStatisticsStrategy();
  private readonly playerStatsStrategy = new PlayerStatisticsStrategy();

  constructor(private readonly registry = new StrategyRegistry()) {}

  public calculateStandings(
    tournament: Tournament,
    options?: {
      groupName?: string;
      phaseName?: string;
      overrideScoringKey?: ScoringStrategyKey;
      overrideTieBreakOrder?: readonly TieBreakStrategyKey[];
      viewerRole?: UserRole;
    }
  ): StandingEntry[] {
    if (options?.viewerRole === "SPECTATOR" && !tournament.getIsPublished()) {
      throw new AuthorizationError(
        "Acceso restringido: el torneo aún no ha sido publicado para consulta pública."
      );
    }

    const scoringKey = options?.overrideScoringKey ?? tournament.rules.scoringStrategyKey;
    const tieBreakKeys = options?.overrideTieBreakOrder ?? tournament.rules.tieBreakOrder;

    const scoringStrategy = this.registry.getScoringStrategy(scoringKey);
    const meta = DISCIPLINE_CATALOG[tournament.disciplineId];
    if (!meta.allowedScoringKeys.includes(scoringKey)) {
      throw new ValidationError(
        `La estrategia ${scoringKey} no es compatible con la disciplina ${meta.name}.`
      );
    }

    const tieBreakStrategies = this.registry.getTieBreakStrategies(tieBreakKeys);

    const officialMatches = tournament.getMatches().filter((m) => {
      if (m.isBye || !m.isFinished() || !m.getScore().isOfficial) return false;
      if (options?.groupName && m.groupName !== options.groupName) return false;
      if (options?.phaseName && m.phaseName !== options.phaseName) return false;
      return true;
    });

    const participantPool = this.resolveParticipantsForScope(tournament, options?.groupName);
    const map = new Map<string, StandingEntry>();

    for (const p of participantPool) {
      map.set(p.id, {
        position: 0,
        participantId: p.id,
        participantName: p.name,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        mapsWon: 0,
        mapsLost: 0,
        mapDifferential: 0,
        roundsWon: 0,
        roundsLost: 0,
        roundDifferential: 0,
        points: 0,
        yellowCards: 0,
        redCards: 0,
        fouls: 0,
        fairPlayPenalty: 0,
        isTied: false,
        tiedWith: [],
      });
    }

    const isMapOrSet =
      meta.category === "ESPORTS" || tournament.disciplineId === "VOLLEYBALL_SETS";

    for (const match of officialMatches) {
      const homeId = match.homeParticipantId;
      const awayId = match.awayParticipantId;
      if (!homeId || !awayId) continue;

      const homeEntry = map.get(homeId);
      const awayEntry = map.get(awayId);
      if (!homeEntry || !awayEntry) continue;

      const score = match.getScore();
      const { homePoints, awayPoints } = scoringStrategy.calculateMatchPoints(match);

      homeEntry.played += 1;
      homeEntry.goalsFor += score.home;
      homeEntry.goalsAgainst += score.away;
      homeEntry.goalDifference = homeEntry.goalsFor - homeEntry.goalsAgainst;
      homeEntry.points += homePoints;

      awayEntry.played += 1;
      awayEntry.goalsFor += score.away;
      awayEntry.goalsAgainst += score.home;
      awayEntry.goalDifference = awayEntry.goalsFor - awayEntry.goalsAgainst;
      awayEntry.points += awayPoints;

      if (isMapOrSet) {
        homeEntry.mapsWon += score.home;
        homeEntry.mapsLost += score.away;
        homeEntry.mapDifferential = homeEntry.mapsWon - homeEntry.mapsLost;

        awayEntry.mapsWon += score.away;
        awayEntry.mapsLost += score.home;
        awayEntry.mapDifferential = awayEntry.mapsWon - awayEntry.mapsLost;

        for (const period of score.periods ?? []) {
          homeEntry.roundsWon += period.home;
          homeEntry.roundsLost += period.away;
          awayEntry.roundsWon += period.away;
          awayEntry.roundsLost += period.home;
        }
        homeEntry.roundDifferential = homeEntry.roundsWon - homeEntry.roundsLost;
        awayEntry.roundDifferential = awayEntry.roundsWon - awayEntry.roundsLost;
      }

      if (score.home > score.away) {
        homeEntry.won += 1;
        awayEntry.lost += 1;
      } else if (score.away > score.home) {
        awayEntry.won += 1;
        homeEntry.lost += 1;
      } else {
        homeEntry.drawn += 1;
        awayEntry.drawn += 1;
      }

      for (const ev of match.getEvents()) {
        const target =
          ev.participantId === homeId
            ? homeEntry
            : ev.participantId === awayId
              ? awayEntry
              : undefined;
        if (!target) continue;
        if (ev.type === "YELLOW_CARD") {
          target.yellowCards += ev.value;
          target.fairPlayPenalty += ev.value;
        } else if (ev.type === "RED_CARD") {
          target.redCards += ev.value;
          target.fairPlayPenalty += ev.value * 3;
        } else if (ev.type === "FOUL") {
          target.fouls += ev.value;
          target.fairPlayPenalty += ev.value;
        }
      }
    }

    const entries = Array.from(map.values());
    return this.sortWithTieBreakers(entries, officialMatches, scoringStrategy, tieBreakStrategies);
  }

  public getDisciplineStatistics(
    tournament: Tournament,
    viewerRole: UserRole = "ORGANIZER"
  ): DisciplineStatisticsBundle {
    if (viewerRole === "SPECTATOR" && !tournament.getIsPublished()) {
      throw new AuthorizationError("El torneo no está publicado para consulta pública.");
    }
    const strategy = this.registry.getStatisticsStrategy(
      tournament.rules.statisticsStrategyKey
    );
    const result = strategy.calculate(tournament)[0];
    if (result) return result;
    return {
      strategyKey: tournament.rules.statisticsStrategyKey,
      teams: this.teamStatsStrategy.calculate(tournament),
      players: this.playerStatsStrategy.calculate(tournament),
    };
  }

  public getTeamStatistics(
    tournament: Tournament,
    viewerRole: UserRole = "ORGANIZER"
  ): TeamStatistics[] {
    if (viewerRole === "SPECTATOR" && !tournament.getIsPublished()) {
      throw new AuthorizationError("El torneo no está publicado para consulta pública.");
    }
    return this.teamStatsStrategy.calculate(tournament);
  }

  public getPlayerStatistics(
    tournament: Tournament,
    viewerRole: UserRole = "ORGANIZER"
  ): PlayerStatistics[] {
    if (viewerRole === "SPECTATOR" && !tournament.getIsPublished()) {
      throw new AuthorizationError("El torneo no está publicado para consulta pública.");
    }
    return this.playerStatsStrategy.calculate(tournament);
  }

  private resolveParticipantsForScope(tournament: Tournament, groupName?: string) {
    const all = tournament.getParticipants();
    if (!groupName) return all;
    const idsInGroup = new Set<string>();
    for (const m of tournament.getMatches()) {
      if (m.groupName === groupName) {
        if (m.homeParticipantId) idsInGroup.add(m.homeParticipantId);
        if (m.awayParticipantId) idsInGroup.add(m.awayParticipantId);
      }
    }
    return all.filter((p) => idsInGroup.has(p.id));
  }

  private sortWithTieBreakers(
    entries: StandingEntry[],
    officialMatches: readonly ReturnType<Tournament["getMatches"]>[number][],
    scoringStrategy: IScoringStrategy,
    tieBreakStrategies: ITieBreakStrategy[]
  ): StandingEntry[] {
    const byPoints = new Map<number, StandingEntry[]>();
    for (const entry of entries) {
      const bucket = byPoints.get(entry.points) ?? [];
      bucket.push(entry);
      byPoints.set(entry.points, bucket);
    }

    const pointLevels = Array.from(byPoints.keys()).sort((a, b) => b - a);
    const ordered: StandingEntry[] = [];

    for (const pts of pointLevels) {
      const bucket = byPoints.get(pts)!;
      if (bucket.length === 1) {
        ordered.push(bucket[0]!);
        continue;
      }

      const tiedIds = bucket.map((b) => b.participantId);
      const comparePair = (a: StandingEntry, b: StandingEntry): number => {
        for (const strategy of tieBreakStrategies) {
          const diff = strategy.compare(a, b, {
            officialMatches,
            scoringStrategy,
            tiedParticipantIds: tiedIds,
          });
          if (diff !== 0) return diff;
        }
        return 0;
      };

      bucket.sort((a, b) => {
        const diff = comparePair(a, b);
        if (diff !== 0) return diff;
        return a.participantName.localeCompare(b.participantName);
      });

      for (let i = 0; i < bucket.length; i++) {
        const current = bucket[i]!;
        const equalPeers = bucket.filter(
          (other) =>
            other.participantId !== current.participantId && comparePair(current, other) === 0
        );
        if (equalPeers.length > 0) {
          current.isTied = true;
          current.tiedWith = equalPeers.map((p) => p.participantId);
        }
        ordered.push(current);
      }
    }

    let currentPosition = 1;
    for (let i = 0; i < ordered.length; i++) {
      const item = ordered[i]!;
      if (i > 0) {
        const prev = ordered[i - 1]!;
        if (item.isTied && item.tiedWith.includes(prev.participantId)) {
          item.position = prev.position;
        } else {
          currentPosition = i + 1;
          item.position = currentPosition;
        }
      } else {
        item.position = 1;
      }
    }

    return ordered;
  }
}

import { Tournament } from "@/domain/entities/Tournament";
import { StatisticsStrategyKey } from "@/domain/entities/types";

export interface TeamStatistics {
  participantId: string;
  participantName: string;
  played: number;
  won: number;
  drawn: number | null;
  lost: number;
  scored: number;
  conceded: number;
  difference: number;
  winPercentage: number | null;
  cleanSheets: number | null;
  mapsWon: number | null;
  mapsLost: number | null;
  roundsWon: number | null;
  roundsLost: number | null;
}

export interface PlayerStatistics {
  playerId: string;
  playerName: string;
  participantId: string;
  participantName: string;
  matchesPlayed: number;
  goals: number | null;
  assists: number | null;
  pointsScored: number | null;
  points2: number | null;
  points3: number | null;
  freeThrows: number | null;
  rebounds: number | null;
  aces: number | null;
  blocks: number | null;
  yellowCards: number | null;
  redCards: number | null;
  fouls: number | null;
  kills: number | null;
  deaths: number | null;
  mvpRounds: number | null;
  kda: number | null;
}

export interface DisciplineStatisticsBundle {
  strategyKey: StatisticsStrategyKey;
  teams: TeamStatistics[];
  players: PlayerStatistics[];
}

export interface IStatisticsStrategy<TOutput = DisciplineStatisticsBundle> {
  readonly key?: StatisticsStrategyKey;
  readonly name: string;
  calculate(tournament: Tournament): TOutput[];
}

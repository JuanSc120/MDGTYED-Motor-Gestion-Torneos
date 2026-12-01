import { Tournament } from "@/domain/entities/Tournament";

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
  aces: number | null;
  yellowCards: number | null;
  redCards: number | null;
  fouls: number | null;
}

export interface IStatisticsStrategy<TOutput> {
  readonly name: string;
  calculate(tournament: Tournament): TOutput[];
}

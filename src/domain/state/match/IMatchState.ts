import type { Match } from "@/domain/entities/Match";
import type { MatchEvent } from "@/domain/entities/MatchEvent";
import type { Tournament } from "@/domain/entities/Tournament";
import type { MatchScore, MatchStatusName } from "@/domain/entities/types";

export interface IMatchState {
  readonly name: MatchStatusName;
  start(match: Match, tournament: Tournament): void;
  halftime(match: Match, tournament: Tournament): void;
  resume(match: Match, tournament: Tournament): void;
  suspend(match: Match, reason: string): void;
  recover(match: Match, tournament: Tournament): void;
  finish(match: Match, tournament: Tournament): void;
  updateScore(match: Match, score: Omit<MatchScore, "isOfficial">, tournament: Tournament): void;
  addEvent(match: Match, event: MatchEvent, tournament: Tournament): void;
}

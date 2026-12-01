import type { Match } from "@/domain/entities/Match";
import type { Participant } from "@/domain/entities/Participant";
import type { Tournament } from "@/domain/entities/Tournament";
import type { TournamentRules } from "@/domain/entities/TournamentRules";
import type { MatchScore, TournamentStatusName } from "@/domain/entities/types";

export interface ITournamentState {
  readonly name: TournamentStatusName;
  canOperateMatches(): boolean;
  openRegistration(tournament: Tournament): void;
  closeRegistration(tournament: Tournament): void;
  reopenRegistration(tournament: Tournament): void;
  registerParticipant(tournament: Tournament, participant: Participant): void;
  removeParticipant(tournament: Tournament, participantId: string): void;
  setMatches(tournament: Tournament, matches: Match[]): void;
  startTournament(tournament: Tournament): void;
  pauseTournament(tournament: Tournament): void;
  resumeTournament(tournament: Tournament): void;
  finalizeTournament(tournament: Tournament): void;
  updateRules(tournament: Tournament, rules: TournamentRules): void;
  correctMatchScore(tournament: Tournament, matchId: string, score: Omit<MatchScore, "isOfficial">): void;
}

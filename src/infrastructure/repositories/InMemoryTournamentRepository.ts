import { Match } from "@/domain/entities/Match";
import { MatchEvent } from "@/domain/entities/MatchEvent";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import { Tournament } from "@/domain/entities/Tournament";
import { TournamentRules } from "@/domain/entities/TournamentRules";
import {
  MatchScore,
  MatchStatusName,
  ScoringStrategyKey,
  SportModality,
  TieBreakStrategyKey,
  TournamentCapacity,
  TournamentFormat,
  TournamentPhaseConfig,
  TournamentStatusName,
} from "@/domain/entities/types";
import { DraftState } from "@/domain/state/tournament/DraftState";
import { RegistrationOpenState } from "@/domain/state/tournament/RegistrationOpenState";
import { InProgressTournamentState } from "@/domain/state/tournament/InProgressTournamentState";
import { PausedTournamentState } from "@/domain/state/tournament/PausedTournamentState";
import { FinalizedTournamentState } from "@/domain/state/tournament/FinalizedTournamentState";
import { ITournamentState } from "@/domain/state/tournament/ITournamentState";
import { ScheduledMatchState } from "@/domain/state/match/ScheduledMatchState";
import { LiveMatchState } from "@/domain/state/match/LiveMatchState";
import { HalftimeMatchState } from "@/domain/state/match/HalftimeMatchState";
import { SuspendedMatchState } from "@/domain/state/match/SuspendedMatchState";
import { FinishedMatchState } from "@/domain/state/match/FinishedMatchState";
import { IMatchState } from "@/domain/state/match/IMatchState";

export interface SerializedTournament {
  id: string;
  name: string;
  modality: SportModality;
  format: TournamentFormat;
  capacity: TournamentCapacity;
  phases: TournamentPhaseConfig[];
  rules: {
    modality: SportModality;
    scoringStrategyKey: ScoringStrategyKey;
    tieBreakOrder: TieBreakStrategyKey[];
    version: number;
    bestOfSets: number;
  };
  state: TournamentStatusName;
  registrationClosed: boolean;
  isPublished: boolean;
  version: number;
  participants: Array<{
    id: string;
    name: string;
    shortName: string;
    players: Array<{
      id: string;
      name: string;
      participantId: string;
      number?: number;
      position?: string;
    }>;
  }>;
  matches: Array<{
    id: string;
    tournamentId: string;
    phaseName: string;
    round: number;
    groupName?: string;
    homeParticipantId: string | null;
    awayParticipantId: string | null;
    isKnockoutMatch: boolean;
    isBye: boolean;
    state: MatchStatusName;
    previousSuspendedState?: MatchStatusName;
    suspensionReason?: string;
    score: MatchScore;
    events: Array<{
      id: string;
      matchId: string;
      participantId: string;
      playerId?: string;
      type: MatchEvent["type"];
      minuteOrPeriod: number;
      value: number;
      createdAt: string;
    }>;
  }>;
}

export interface ITournamentRepository {
  save(tournament: Tournament): void;
  findById(id: string): Tournament | undefined;
  findAll(): Tournament[];
  delete(id: string): void;
  exportSnapshot(): string;
  importSnapshot(json: string): void;
}

export class InMemoryTournamentRepository implements ITournamentRepository {
  private readonly store = new Map<string, SerializedTournament>();

  public save(tournament: Tournament): void {
    this.store.set(tournament.id, InMemoryTournamentRepository.serialize(tournament));
  }

  public findById(id: string): Tournament | undefined {
    const raw = this.store.get(id);
    return raw ? InMemoryTournamentRepository.deserialize(raw) : undefined;
  }

  public findAll(): Tournament[] {
    return Array.from(this.store.values()).map((raw) =>
      InMemoryTournamentRepository.deserialize(raw)
    );
  }

  public delete(id: string): void {
    this.store.delete(id);
  }

  public exportSnapshot(): string {
    return JSON.stringify(Array.from(this.store.values()));
  }

  public importSnapshot(json: string): void {
    const parsed = JSON.parse(json) as SerializedTournament[];
    this.store.clear();
    for (const item of parsed) {
      this.store.set(item.id, item);
    }
  }

  public static serialize(tournament: Tournament): SerializedTournament {
    return {
      id: tournament.id,
      name: tournament.name,
      modality: tournament.modality,
      format: tournament.format,
      capacity: { ...tournament.capacity },
      phases: tournament.phases.map((p) => ({ ...p })),
      rules: {
        modality: tournament.rules.modality,
        scoringStrategyKey: tournament.rules.scoringStrategyKey,
        tieBreakOrder: [...tournament.rules.tieBreakOrder],
        version: tournament.rules.version,
        bestOfSets: tournament.rules.bestOfSets,
      },
      state: tournament.getStatus(),
      registrationClosed: tournament.isRegistrationClosed(),
      isPublished: tournament.getIsPublished(),
      version: tournament.version,
      participants: tournament.getParticipants().map((p) => ({
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        players: p.getPlayers().map((pl) => ({
          id: pl.id,
          name: pl.name,
          participantId: pl.participantId,
          number: pl.number,
          position: pl.position,
        })),
      })),
      matches: tournament.getMatches().map((m) => {
        const matchState = m.getState();
        const prevName =
          matchState instanceof SuspendedMatchState
            ? matchState.getPreviousStateName()
            : undefined;
        return {
          id: m.id,
          tournamentId: m.tournamentId,
          phaseName: m.phaseName,
          round: m.round,
          groupName: m.groupName,
          homeParticipantId: m.homeParticipantId,
          awayParticipantId: m.awayParticipantId,
          isKnockoutMatch: m.isKnockoutMatch,
          isBye: m.isBye,
          state: m.getStatus(),
          previousSuspendedState: prevName,
          suspensionReason: m.getSuspensionReason(),
          score: m.getScore(),
          events: m.getEvents().map((ev) => ({
            id: ev.id,
            matchId: ev.matchId,
            participantId: ev.participantId,
            playerId: ev.playerId,
            type: ev.type,
            minuteOrPeriod: ev.minuteOrPeriod,
            value: ev.value,
            createdAt: ev.createdAt.toISOString(),
          })),
        };
      }),
    };
  }

  public static deserialize(raw: SerializedTournament): Tournament {
    const rules = new TournamentRules({
      modality: raw.rules.modality,
      scoringStrategyKey: raw.rules.scoringStrategyKey,
      tieBreakOrder: raw.rules.tieBreakOrder,
      version: raw.rules.version,
      bestOfSets: raw.rules.bestOfSets,
    });

    const tournament = new Tournament({
      id: raw.id,
      name: raw.name,
      modality: raw.modality,
      format: raw.format,
      capacity: raw.capacity,
      phases: raw.phases,
      rules,
      isPublished: raw.isPublished,
      initialState: this.restoreTournamentState(raw.state),
    });

    tournament.setRegistrationClosed(raw.registrationClosed);

    for (const p of raw.participants) {
      const players = p.players.map(
        (pl) =>
          new Player({
            id: pl.id,
            name: pl.name,
            participantId: pl.participantId,
            number: pl.number,
            position: pl.position,
          })
      );
      tournament.addInternalParticipant(
        new Participant({
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          players,
        })
      );
    }

    const matches = raw.matches.map((m) => {
      const match = new Match({
        id: m.id,
        tournamentId: m.tournamentId,
        phaseName: m.phaseName,
        round: m.round,
        groupName: m.groupName,
        homeParticipantId: m.homeParticipantId,
        awayParticipantId: m.awayParticipantId,
        isKnockoutMatch: m.isKnockoutMatch,
        isBye: m.isBye,
        initialState: this.restoreMatchState(m.state, m.previousSuspendedState),
      });
      match.setInternalScore(m.score);
      match.setSuspensionReason(m.suspensionReason);
      for (const ev of m.events) {
        match.appendEvent(
          new MatchEvent({
            id: ev.id,
            matchId: ev.matchId,
            participantId: ev.participantId,
            playerId: ev.playerId,
            type: ev.type,
            minuteOrPeriod: ev.minuteOrPeriod,
            value: ev.value,
            createdAt: new Date(ev.createdAt),
          })
        );
      }
      return match;
    });

    tournament.setInternalMatches(matches);
    while (tournament.version < raw.version) {
      tournament.setPublished(raw.isPublished);
    }
    return tournament;
  }

  private static restoreTournamentState(status: TournamentStatusName): ITournamentState {
    switch (status) {
      case "DRAFT":
        return new DraftState();
      case "REGISTRATION_OPEN":
        return new RegistrationOpenState();
      case "IN_PROGRESS":
        return new InProgressTournamentState();
      case "PAUSED":
        return new PausedTournamentState();
      case "FINALIZED":
        return new FinalizedTournamentState();
    }
  }

  private static restoreMatchState(
    status: MatchStatusName,
    previousSuspended?: MatchStatusName
  ): IMatchState {
    switch (status) {
      case "SCHEDULED":
        return new ScheduledMatchState();
      case "LIVE":
        return new LiveMatchState();
      case "HALFTIME":
        return new HalftimeMatchState();
      case "SUSPENDED":
        return new SuspendedMatchState(
          this.restoreMatchState(previousSuspended ?? "SCHEDULED")
        );
      case "FINISHED":
        return new FinishedMatchState();
    }
  }
}

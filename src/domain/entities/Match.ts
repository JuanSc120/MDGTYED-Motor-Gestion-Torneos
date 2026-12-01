import { MatchEvent } from "./MatchEvent";
import { MatchScore, MatchStatusName } from "./types";
import type { Tournament } from "./Tournament";
import { IMatchState } from "@/domain/state/match/IMatchState";
import { ScheduledMatchState } from "@/domain/state/match/ScheduledMatchState";
import { FinishedMatchState } from "@/domain/state/match/FinishedMatchState";

export interface MatchProps {
  id: string;
  tournamentId: string;
  phaseName: string;
  round: number;
  groupName?: string;
  homeParticipantId: string | null;
  awayParticipantId: string | null;
  isKnockoutMatch?: boolean;
  isBye?: boolean;
  initialState?: IMatchState;
}

export class Match {
  public readonly id: string;
  public readonly tournamentId: string;
  public readonly phaseName: string;
  public readonly round: number;
  public readonly groupName?: string;
  public homeParticipantId: string | null;
  public awayParticipantId: string | null;
  public readonly isKnockoutMatch: boolean;
  public readonly isBye: boolean;

  private state: IMatchState;
  private score: MatchScore;
  private readonly events: MatchEvent[] = [];
  private suspensionReason?: string;

  constructor(props: MatchProps) {
    this.id = props.id;
    this.tournamentId = props.tournamentId;
    this.phaseName = props.phaseName;
    this.round = props.round;
    this.groupName = props.groupName;
    this.homeParticipantId = props.homeParticipantId;
    this.awayParticipantId = props.awayParticipantId;
    this.isKnockoutMatch = props.isKnockoutMatch ?? false;
    this.isBye = props.isBye ?? false;

    if (this.isBye) {
      this.state = props.initialState ?? new FinishedMatchState();
      this.score = { home: 0, away: 0, isOfficial: true };
    } else {
      this.state = props.initialState ?? new ScheduledMatchState();
      this.score = { home: 0, away: 0, isOfficial: false };
    }
  }

  public getStatus(): MatchStatusName {
    return this.state.name;
  }

  public getState(): IMatchState {
    return this.state;
  }

  public setState(state: IMatchState): void {
    this.state = state;
  }

  public getScore(): MatchScore {
    return {
      ...this.score,
      sets: this.score.sets ? this.score.sets.map((s) => ({ ...s })) : undefined,
    };
  }

  public setInternalScore(score: MatchScore): void {
    this.score = {
      ...score,
      sets: score.sets ? score.sets.map((s) => ({ ...s })) : undefined,
    };
  }

  public getEvents(): readonly MatchEvent[] {
    return [...this.events];
  }

  public appendEvent(event: MatchEvent): void {
    if (this.events.some((e) => e.id === event.id)) {
      return;
    }
    this.events.push(event);
  }

  public replaceEventsForCorrection(events: MatchEvent[]): void {
    this.events.length = 0;
    this.events.push(...events);
  }

  public getSuspensionReason(): string | undefined {
    return this.suspensionReason;
  }

  public setSuspensionReason(reason: string | undefined): void {
    this.suspensionReason = reason;
  }

  public isFinished(): boolean {
    return this.state.name === "FINISHED";
  }

  public start(tournament: Tournament): void {
    this.state.start(this, tournament);
  }

  public halftime(tournament: Tournament): void {
    this.state.halftime(this, tournament);
  }

  public resume(tournament: Tournament): void {
    this.state.resume(this, tournament);
  }

  public suspend(reason: string): void {
    this.state.suspend(this, reason);
  }

  public recover(tournament: Tournament): void {
    this.state.recover(this, tournament);
  }

  public finish(tournament: Tournament): void {
    this.state.finish(this, tournament);
  }

  public updateScore(score: Omit<MatchScore, "isOfficial">, tournament: Tournament): void {
    this.state.updateScore(this, score, tournament);
  }

  public addEvent(event: MatchEvent, tournament: Tournament): void {
    this.state.addEvent(this, event, tournament);
  }

  public getWinnerId(): string | null {
    if (this.isBye) {
      return this.homeParticipantId ?? this.awayParticipantId;
    }
    if (!this.isFinished()) {
      return null;
    }
    if (this.score.home > this.score.away) {
      return this.homeParticipantId;
    }
    if (this.score.away > this.score.home) {
      return this.awayParticipantId;
    }
    return null;
  }
}

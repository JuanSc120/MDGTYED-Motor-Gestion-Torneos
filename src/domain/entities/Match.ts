import { MatchEvent } from "./MatchEvent";
import {
  BracketSide,
  MatchPeriod,
  MatchScore,
  MatchStatusName,
  SeriesFormat,
} from "./types";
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
  bracketSide?: BracketSide;
  matchLabel?: string;
  matchOrder?: number;
  seriesFormat?: SeriesFormat;
  nextWinnerMatchId?: string | null;
  nextWinnerSlot?: "home" | "away";
  nextLoserMatchId?: string | null;
  nextLoserSlot?: "home" | "away";
  periods?: MatchPeriod[];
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
  public readonly bracketSide?: BracketSide;
  public readonly matchLabel?: string;
  public readonly matchOrder: number;
  public readonly seriesFormat?: SeriesFormat;
  public nextWinnerMatchId: string | null;
  public nextWinnerSlot?: "home" | "away";
  public nextLoserMatchId: string | null;
  public nextLoserSlot?: "home" | "away";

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
    this.bracketSide = props.bracketSide;
    this.matchLabel = props.matchLabel;
    this.matchOrder = props.matchOrder ?? 1;
    this.seriesFormat = props.seriesFormat;
    this.nextWinnerMatchId = props.nextWinnerMatchId ?? null;
    this.nextWinnerSlot = props.nextWinnerSlot;
    this.nextLoserMatchId = props.nextLoserMatchId ?? null;
    this.nextLoserSlot = props.nextLoserSlot;

    const initialPeriods = props.periods ? props.periods.map((p) => ({ ...p })) : [];

    if (this.isBye) {
      this.state = props.initialState ?? new FinishedMatchState();
      this.score = {
        home: 0,
        away: 0,
        periods: initialPeriods.length > 0 ? initialPeriods : undefined,
        isOfficial: true,
      };
    } else {
      this.state = props.initialState ?? new ScheduledMatchState();
      this.score = {
        home: 0,
        away: 0,
        periods: initialPeriods.length > 0 ? initialPeriods : undefined,
        isOfficial: false,
      };
    }
  }

  public get homeScore(): number {
    return this.score.home;
  }

  public get awayScore(): number {
    return this.score.away;
  }

  public get periods(): readonly MatchPeriod[] {
    return this.getPeriods();
  }

  public getPeriods(): readonly MatchPeriod[] {
    if (this.score.periods && this.score.periods.length > 0) {
      return this.score.periods.map((p) => ({ ...p }));
    }
    if (this.score.sets && this.score.sets.length > 0) {
      return this.score.sets.map((s, idx) => ({
        number: idx + 1,
        label: `Parcial ${idx + 1}`,
        home: s.home,
        away: s.away,
      }));
    }
    return [];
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
    const periods = this.score.periods ? this.score.periods.map((p) => ({ ...p })) : undefined;
    const sets = this.score.sets
      ? this.score.sets.map((s) => ({ ...s }))
      : periods
        ? periods.map((p) => ({ home: p.home, away: p.away }))
        : undefined;

    return {
      home: this.score.home,
      away: this.score.away,
      isOfficial: this.score.isOfficial,
      ...(sets ? { sets } : {}),
      ...(periods ? { periods } : {}),
    };
  }

  public setInternalScore(score: MatchScore): void {
    const periods = score.periods
      ? score.periods.map((p, idx) => ({
          number: p.number || idx + 1,
          label: p.label || `Parcial ${idx + 1}`,
          home: p.home,
          away: p.away,
        }))
      : score.sets
        ? score.sets.map((s, idx) => ({
            number: idx + 1,
            label: `Set ${idx + 1}`,
            home: s.home,
            away: s.away,
          }))
        : undefined;

    const sets = score.sets
      ? score.sets.map((s) => ({ ...s }))
      : periods
        ? periods.map((p) => ({ home: p.home, away: p.away }))
        : undefined;

    this.score = {
      home: score.home,
      away: score.away,
      isOfficial: score.isOfficial,
      ...(sets ? { sets } : {}),
      ...(periods ? { periods } : {}),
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

  public getLoserId(): string | null {
    if (this.isBye || !this.isFinished()) {
      return null;
    }
    const winnerId = this.getWinnerId();
    if (!winnerId) return null;
    return winnerId === this.homeParticipantId ? this.awayParticipantId : this.homeParticipantId;
  }
}

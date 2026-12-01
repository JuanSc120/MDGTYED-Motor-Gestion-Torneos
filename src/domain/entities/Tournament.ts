import { ConcurrencyConflictError, ValidationError } from "@/domain/errors/DomainError";
import { ITournamentState } from "@/domain/state/tournament/ITournamentState";
import { DraftState } from "@/domain/state/tournament/DraftState";
import { Match } from "./Match";
import { Participant } from "./Participant";
import { TournamentRules } from "./TournamentRules";
import {
  MatchScore,
  SportModality,
  TournamentCapacity,
  TournamentFormat,
  TournamentPhaseConfig,
  TournamentStatusName,
} from "./types";

export interface TournamentProps {
  id: string;
  name: string;
  modality: SportModality;
  format: TournamentFormat;
  capacity: TournamentCapacity;
  phases: TournamentPhaseConfig[];
  rules: TournamentRules;
  isPublished?: boolean;
  initialState?: ITournamentState;
}

export class Tournament {
  public readonly id: string;
  public readonly name: string;
  public readonly modality: SportModality;
  public readonly format: TournamentFormat;
  public readonly capacity: TournamentCapacity;
  public readonly phases: readonly TournamentPhaseConfig[];

  private _rules: TournamentRules;
  private state: ITournamentState;
  private registrationClosed = false;
  private isPublished: boolean;
  private _version = 1;

  private readonly participants: Participant[] = [];
  private matches: Match[] = [];

  constructor(props: TournamentProps) {
    this.id = props.id;
    this.name = props.name;
    this.modality = props.modality;
    this.format = props.format;
    this.capacity = { ...props.capacity };
    this.phases = props.phases.map((p) => ({ ...p }));
    this._rules = props.rules;
    this.isPublished = props.isPublished ?? false;
    this.state = props.initialState ?? new DraftState();
  }

  public get rules(): TournamentRules {
    return this._rules;
  }

  public get version(): number {
    return this._version;
  }

  public getStatus(): TournamentStatusName {
    return this.state.name;
  }

  public getState(): ITournamentState {
    return this.state;
  }

  public setState(state: ITournamentState): void {
    this.state = state;
    this._version += 1;
  }

  public canOperateMatches(): boolean {
    return this.state.canOperateMatches();
  }

  public isRegistrationClosed(): boolean {
    return this.registrationClosed;
  }

  public setRegistrationClosed(closed: boolean): void {
    this.registrationClosed = closed;
    this._version += 1;
  }

  public getIsPublished(): boolean {
    return this.isPublished;
  }

  public setPublished(published: boolean): void {
    this.isPublished = published;
    this._version += 1;
  }

  public getParticipants(): readonly Participant[] {
    return [...this.participants];
  }

  public getParticipantById(id: string): Participant | undefined {
    return this.participants.find((p) => p.id === id);
  }

  public addInternalParticipant(participant: Participant): void {
    this.participants.push(participant);
    this._version += 1;
  }

  public removeInternalParticipant(participantId: string): void {
    const idx = this.participants.findIndex((p) => p.id === participantId);
    if (idx === -1) {
      throw new ValidationError(`No se encontró al participante ${participantId}.`);
    }
    this.participants.splice(idx, 1);
    this._version += 1;
  }

  public getMatches(): readonly Match[] {
    return [...this.matches];
  }

  public getMatchById(matchId: string): Match | undefined {
    return this.matches.find((m) => m.id === matchId);
  }

  public setInternalMatches(matches: Match[]): void {
    this.matches = [...matches];
    this._version += 1;
  }

  public setInternalRules(rules: TournamentRules): void {
    this._rules = rules;
    this._version += 1;
  }

  public assertVersion(expectedVersion?: number): void {
    if (expectedVersion !== undefined && expectedVersion !== this._version) {
      throw new ConcurrencyConflictError(
        `Conflicto de concurrencia: versión esperada ${expectedVersion}, versión actual ${this._version}. Actualice los datos antes de reintentar.`
      );
    }
  }

  public openRegistration(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.openRegistration(this);
  }

  public closeRegistration(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.closeRegistration(this);
  }

  public reopenRegistration(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.reopenRegistration(this);
  }

  public registerParticipant(participant: Participant, expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.registerParticipant(this, participant);
  }

  public removeParticipant(participantId: string, expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.removeParticipant(this, participantId);
  }

  public setMatches(matches: Match[], expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.setMatches(this, matches);
  }

  public startTournament(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.startTournament(this);
  }

  public pauseTournament(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.pauseTournament(this);
  }

  public resumeTournament(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.resumeTournament(this);
  }

  public finalizeTournament(expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.finalizeTournament(this);
  }

  public updateRules(rules: TournamentRules, expectedVersion?: number): void {
    this.assertVersion(expectedVersion);
    this.state.updateRules(this, rules);
  }

  public correctMatchScore(
    matchId: string,
    score: Omit<MatchScore, "isOfficial">,
    expectedVersion?: number
  ): void {
    this.assertVersion(expectedVersion);
    this.state.correctMatchScore(this, matchId, score);
    this._version += 1;
  }
}

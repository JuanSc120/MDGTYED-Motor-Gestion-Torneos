import { Match } from "@/domain/entities/Match";
import { MatchEvent } from "@/domain/entities/MatchEvent";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import { Tournament } from "@/domain/entities/Tournament";
import { TournamentRules } from "@/domain/entities/TournamentRules";
import {
  BracketSide,
  CrestIcon,
  CrestStyle,
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  DisciplineId,
  DisciplineRuntimeConfig,
  LegacyTournamentFormat,
  MatchScore,
  MatchStatusName,
  ScoringStrategyKey,
  SeriesFormat,
  SportModality,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentCapacity,
  TournamentFormat,
  TournamentPhaseConfig,
  TournamentStatusName,
  modalityToDisciplineId,
  normalizeTournamentFormat,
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
  organizer: string;
  category: DisciplineCategory;
  disciplineId: DisciplineId;
  modality: SportModality;
  format: TournamentFormat;
  seriesFormat: SeriesFormat;
  groupsCount?: number;
  capacity: TournamentCapacity;
  phases: TournamentPhaseConfig[];
  disciplineConfig?: DisciplineRuntimeConfig;
  createdAt: string;
  rules: {
    disciplineId: DisciplineId;
    category: DisciplineCategory;
    modality: SportModality;
    seriesFormat: SeriesFormat;
    scoringStrategyKey: ScoringStrategyKey;
    tieBreakOrder: TieBreakStrategyKey[];
    statisticsStrategyKey: StatisticsStrategyKey;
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
    tag: string;
    primaryColor: string;
    secondaryColor: string;
    crestStyle: CrestStyle;
    crestIcon?: CrestIcon;
    customLogoUrl?: string;
    seed?: number;
    region?: string;
    players: Array<{
      id: string;
      name: string;
      participantId: string;
      number?: number;
      position?: string;
      ign?: string;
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
    bracketSide?: BracketSide;
    matchLabel?: string;
    matchOrder?: number;
    seriesFormat?: SeriesFormat;
    nextWinnerMatchId?: string | null;
    nextWinnerSlot?: "home" | "away";
    nextLoserMatchId?: string | null;
    nextLoserSlot?: "home" | "away";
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
      note?: string;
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
  protected readonly store = new Map<string, SerializedTournament>();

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
      organizer: tournament.organizer,
      category: tournament.category,
      disciplineId: tournament.disciplineId,
      modality: tournament.modality,
      format: tournament.format,
      seriesFormat: tournament.seriesFormat,
      groupsCount: tournament.groupsCount,
      capacity: { ...tournament.capacity },
      phases: tournament.phases.map((p) => ({ ...p })),
      disciplineConfig: tournament.disciplineConfig
        ? {
            ...tournament.disciplineConfig,
            mapPool: tournament.disciplineConfig.mapPool
              ? [...tournament.disciplineConfig.mapPool]
              : undefined,
          }
        : undefined,
      createdAt: tournament.createdAt,
      rules: {
        disciplineId: tournament.rules.disciplineId,
        category: tournament.rules.category,
        modality: tournament.rules.modality,
        seriesFormat: tournament.rules.seriesFormat,
        scoringStrategyKey: tournament.rules.scoringStrategyKey,
        tieBreakOrder: [...tournament.rules.tieBreakOrder],
        statisticsStrategyKey: tournament.rules.statisticsStrategyKey,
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
        tag: p.tag,
        primaryColor: p.primaryColor,
        secondaryColor: p.secondaryColor,
        crestStyle: p.crestStyle,
        crestIcon: p.crestIcon,
        customLogoUrl: p.customLogoUrl,
        seed: p.seed,
        region: p.region,
        players: p.getPlayers().map((pl) => ({
          id: pl.id,
          name: pl.name,
          participantId: pl.participantId,
          number: pl.number,
          position: pl.position,
          ign: pl.ign,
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
          bracketSide: m.bracketSide,
          matchLabel: m.matchLabel,
          matchOrder: m.matchOrder,
          seriesFormat: m.seriesFormat,
          nextWinnerMatchId: m.nextWinnerMatchId,
          nextWinnerSlot: m.nextWinnerSlot,
          nextLoserMatchId: m.nextLoserMatchId,
          nextLoserSlot: m.nextLoserSlot,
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
            note: ev.note,
            createdAt: ev.createdAt.toISOString(),
          })),
        };
      }),
    };
  }

  public static deserialize(raw: SerializedTournament): Tournament {
    const resolvedDiscipline: DisciplineId =
      raw.disciplineId ?? modalityToDisciplineId(raw.modality ?? "FOOTBALL");
    const meta = DISCIPLINE_CATALOG[resolvedDiscipline];

    const rules = new TournamentRules({
      disciplineId: raw.rules.disciplineId ?? resolvedDiscipline,
      category: raw.rules.category ?? meta.category,
      seriesFormat: raw.rules.seriesFormat ?? raw.seriesFormat ?? meta.defaultSeriesFormat,
      scoringStrategyKey: raw.rules.scoringStrategyKey,
      tieBreakOrder: raw.rules.tieBreakOrder,
      statisticsStrategyKey: raw.rules.statisticsStrategyKey ?? meta.defaultStatisticsKey,
      version: raw.rules.version,
      bestOfSets: raw.rules.bestOfSets,
    });

    const tournament = new Tournament({
      id: raw.id,
      name: raw.name,
      organizer: raw.organizer,
      category: raw.category ?? meta.category,
      disciplineId: resolvedDiscipline,
      format: normalizeTournamentFormat(raw.format as TournamentFormat | LegacyTournamentFormat),
      seriesFormat: raw.seriesFormat ?? rules.seriesFormat,
      groupsCount: raw.groupsCount,
      capacity: raw.capacity,
      phases: raw.phases,
      disciplineConfig: raw.disciplineConfig,
      rules,
      isPublished: raw.isPublished,
      initialState: this.restoreTournamentState(raw.state),
      createdAt: raw.createdAt,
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
            ign: pl.ign,
          })
      );
      tournament.addInternalParticipant(
        new Participant({
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          tag: p.tag,
          primaryColor: p.primaryColor,
          secondaryColor: p.secondaryColor,
          crestStyle: p.crestStyle,
          crestIcon: p.crestIcon,
          customLogoUrl: p.customLogoUrl,
          seed: p.seed,
          region: p.region,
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
        bracketSide: m.bracketSide,
        matchLabel: m.matchLabel,
        matchOrder: m.matchOrder,
        seriesFormat: m.seriesFormat,
        nextWinnerMatchId: m.nextWinnerMatchId,
        nextWinnerSlot: m.nextWinnerSlot,
        nextLoserMatchId: m.nextLoserMatchId,
        nextLoserSlot: m.nextLoserSlot,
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
            note: ev.note,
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

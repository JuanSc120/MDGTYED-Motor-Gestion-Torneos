import { Match } from "@/domain/entities/Match";
import { Participant } from "@/domain/entities/Participant";
import { SeriesFormat, TournamentPhaseConfig } from "@/domain/entities/types";

export interface FixtureGenerationInput {
  tournamentId: string;
  participants: readonly Participant[];
  phases: readonly TournamentPhaseConfig[];
  seriesFormat?: SeriesFormat;
}

export interface IFixtureGenerator {
  generate(input: FixtureGenerationInput): Match[];
}

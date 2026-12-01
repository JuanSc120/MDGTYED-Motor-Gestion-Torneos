import { TieBreakStrategyKey } from "@/domain/entities/types";
import { ITieBreakStrategy, StandingEntry } from "./ITieBreakStrategy";

export class RoundDifferentialStrategy implements ITieBreakStrategy {
  public readonly key: TieBreakStrategyKey = "ROUND_DIFFERENTIAL";
  public readonly label = "Diferencia de rondas (Valorant / CS2)";

  public compare(a: StandingEntry, b: StandingEntry): number {
    return b.roundDifferential - a.roundDifferential;
  }
}

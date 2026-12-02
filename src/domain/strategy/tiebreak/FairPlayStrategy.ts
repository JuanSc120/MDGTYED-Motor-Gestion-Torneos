import { TieBreakStrategyKey } from "@/domain/entities/types";
import { ITieBreakStrategy, StandingEntry } from "./ITieBreakStrategy";

export class FairPlayStrategy implements ITieBreakStrategy {
  public readonly key: TieBreakStrategyKey = "FAIR_PLAY";
  public readonly label = "Fair Play (menor cantidad de tarjetas / faltas)";

  public compare(a: StandingEntry, b: StandingEntry): number {
    return a.fairPlayPenalty - b.fairPlayPenalty;
  }
}

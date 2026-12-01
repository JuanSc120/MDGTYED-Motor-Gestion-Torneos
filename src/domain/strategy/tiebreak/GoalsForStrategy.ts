import { TieBreakStrategyKey } from "@/domain/entities/types";
import { ITieBreakStrategy, StandingEntry } from "./ITieBreakStrategy";

export class GoalsForStrategy implements ITieBreakStrategy {
  public readonly key: TieBreakStrategyKey = "GOALS_FOR";
  public readonly label = "Goles / tantos a favor";

  public compare(a: StandingEntry, b: StandingEntry): number {
    return b.goalsFor - a.goalsFor;
  }
}

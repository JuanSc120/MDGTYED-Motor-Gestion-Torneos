import { TieBreakStrategyKey } from "@/domain/entities/types";
import { ITieBreakStrategy, StandingEntry } from "./ITieBreakStrategy";

export class GoalDifferenceStrategy implements ITieBreakStrategy {
  public readonly key: TieBreakStrategyKey = "GOAL_DIFFERENCE";
  public readonly label = "Diferencia de goles / tantos";

  public compare(a: StandingEntry, b: StandingEntry): number {
    return b.goalDifference - a.goalDifference;
  }
}

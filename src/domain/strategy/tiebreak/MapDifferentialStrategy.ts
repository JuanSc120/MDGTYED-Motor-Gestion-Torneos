import { TieBreakStrategyKey } from "@/domain/entities/types";
import { ITieBreakStrategy, StandingEntry } from "./ITieBreakStrategy";

export class MapDifferentialStrategy implements ITieBreakStrategy {
  public readonly key: TieBreakStrategyKey = "MAP_DIFFERENTIAL";
  public readonly label = "Diferencia de mapas / sets";

  public compare(a: StandingEntry, b: StandingEntry): number {
    return b.mapDifferential - a.mapDifferential;
  }
}

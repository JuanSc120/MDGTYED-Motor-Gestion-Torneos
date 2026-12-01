export type DisciplineCategory = "TRADITIONAL_SPORT" | "ESPORTS";

export type DisciplineId =
  | "FOOTBALL"
  | "BASKETBALL"
  | "VOLLEYBALL_SETS"
  | "VALORANT"
  | "LOL"
  | "CS2"
  | "EA_FC"
  | "DOTA2"
  | "ROCKET_LEAGUE"
  | "CUSTOM_ESPORT";

export type SeriesFormat =
  | "SINGLE_MATCH"
  | "HOME_AND_AWAY"
  | "BO1"
  | "BO3"
  | "BO5";

export type TournamentFormat =
  | "ROUND_ROBIN"
  | "SINGLE_ELIMINATION"
  | "DOUBLE_ELIMINATION"
  | "SWISS_STAGE"
  | "GROUPS_PLAYOFFS";

export type LegacySportModality = "FOOTBALL" | "BASKETBALL" | "SETS";
export type LegacyTournamentFormat = "LEAGUE" | "KNOCKOUT" | "GROUPS_PLAYOFFS";

export type ScoringStrategyKey =
  | "FOOTBALL_3_1_0"
  | "FOOTBALL_2_1_0"
  | "BASKETBALL_2_1"
  | "SETS_3_2_1_0"
  | "ESPORTS_SERIES_3_0"
  | "ESPORTS_MAP_SPLIT";

export type TieBreakStrategyKey =
  | "GOAL_DIFFERENCE"
  | "HEAD_TO_HEAD"
  | "GOALS_FOR"
  | "FAIR_PLAY"
  | "MAP_DIFFERENTIAL"
  | "ROUND_DIFFERENTIAL";

export type StatisticsStrategyKey =
  | "FOOTBALL_STATS"
  | "BASKETBALL_STATS"
  | "SETS_STATS"
  | "ESPORTS_STATS";

export type MatchEventType =
  | "GOAL"
  | "ASSIST"
  | "YELLOW_CARD"
  | "RED_CARD"
  | "POINT"
  | "POINTS_2"
  | "POINTS_3"
  | "FREE_THROW"
  | "REBOUND"
  | "FOUL"
  | "SET_WIN"
  | "ACE"
  | "BLOCK"
  | "SET_POINT"
  | "MAP_WIN"
  | "KILL"
  | "DEATH"
  | "MVP_ROUND";

export interface DisciplineMetadata {
  id: DisciplineId;
  name: string;
  shortTag: string;
  category: DisciplineCategory;
  description: string;
  legacyModality: LegacySportModality;
  defaultSeriesFormat: SeriesFormat;
  recommendedTournamentFormat: TournamentFormat;
  allowedSeriesFormats: readonly SeriesFormat[];
  allowedEvents: readonly MatchEventType[];
  allowedScoringKeys: readonly ScoringStrategyKey[];
  defaultScoringKey: ScoringStrategyKey;
  defaultTieBreakOrder: readonly TieBreakStrategyKey[];
  defaultStatisticsKey: StatisticsStrategyKey;
  allowsDraw: boolean;
  allowsHalftime: boolean;
  periodLabel: string;
  halftimeLabel: string;
  isTacticalShooter: boolean;
}

export const DISCIPLINE_CATALOG: Record<DisciplineId, DisciplineMetadata> = {
  FOOTBALL: {
    id: "FOOTBALL",
    name: "Fútbol",
    shortTag: "FUT",
    category: "TRADITIONAL_SPORT",
    description: "Fútbol 11 / Sala / 7 con goles, asistencias y tarjetas disciplinarias.",
    legacyModality: "FOOTBALL",
    defaultSeriesFormat: "SINGLE_MATCH",
    recommendedTournamentFormat: "ROUND_ROBIN",
    allowedSeriesFormats: ["SINGLE_MATCH", "HOME_AND_AWAY"],
    allowedEvents: ["GOAL", "ASSIST", "YELLOW_CARD", "RED_CARD"],
    allowedScoringKeys: ["FOOTBALL_3_1_0", "FOOTBALL_2_1_0"],
    defaultScoringKey: "FOOTBALL_3_1_0",
    defaultTieBreakOrder: ["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR", "FAIR_PLAY"],
    defaultStatisticsKey: "FOOTBALL_STATS",
    allowsDraw: true,
    allowsHalftime: true,
    periodLabel: "Tiempo",
    halftimeLabel: "Entretiempo",
    isTacticalShooter: false,
  },
  BASKETBALL: {
    id: "BASKETBALL",
    name: "Baloncesto",
    shortTag: "BAS",
    category: "TRADITIONAL_SPORT",
    description: "Baloncesto por cuartos con puntos de 2/3, tiros libres, rebotes y faltas.",
    legacyModality: "BASKETBALL",
    defaultSeriesFormat: "SINGLE_MATCH",
    recommendedTournamentFormat: "GROUPS_PLAYOFFS",
    allowedSeriesFormats: ["SINGLE_MATCH", "HOME_AND_AWAY", "BO3", "BO5"],
    allowedEvents: ["POINTS_2", "POINTS_3", "FREE_THROW", "REBOUND", "ASSIST", "FOUL", "POINT"],
    allowedScoringKeys: ["BASKETBALL_2_1"],
    defaultScoringKey: "BASKETBALL_2_1",
    defaultTieBreakOrder: ["HEAD_TO_HEAD", "GOAL_DIFFERENCE", "GOALS_FOR", "FAIR_PLAY"],
    defaultStatisticsKey: "BASKETBALL_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Cuarto",
    halftimeLabel: "Descanso",
    isTacticalShooter: false,
  },
  VOLLEYBALL_SETS: {
    id: "VOLLEYBALL_SETS",
    name: "Voleibol / Deportes por Sets",
    shortTag: "VOL",
    category: "TRADITIONAL_SPORT",
    description: "Competiciones al mejor de 3 o 5 sets con puntos por tie-break (3-2).",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO5",
    recommendedTournamentFormat: "ROUND_ROBIN",
    allowedSeriesFormats: ["BO3", "BO5"],
    allowedEvents: ["SET_WIN", "ACE", "BLOCK", "SET_POINT", "FOUL"],
    allowedScoringKeys: ["SETS_3_2_1_0"],
    defaultScoringKey: "SETS_3_2_1_0",
    defaultTieBreakOrder: ["MAP_DIFFERENTIAL", "HEAD_TO_HEAD", "GOAL_DIFFERENCE", "GOALS_FOR"],
    defaultStatisticsKey: "SETS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Set",
    halftimeLabel: "Cambio de Set",
    isTacticalShooter: false,
  },
  VALORANT: {
    id: "VALORANT",
    name: "Valorant",
    shortTag: "VAL",
    category: "ESPORTS",
    description: "Shooter táctico 5v5 por mapas y rondas estilo VCT con KDA y diferencial de rondas.",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO3",
    recommendedTournamentFormat: "DOUBLE_ELIMINATION",
    allowedSeriesFormats: ["BO1", "BO3", "BO5"],
    allowedEvents: ["MAP_WIN", "KILL", "DEATH", "ASSIST", "MVP_ROUND"],
    allowedScoringKeys: ["ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT"],
    defaultScoringKey: "ESPORTS_SERIES_3_0",
    defaultTieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"],
    defaultStatisticsKey: "ESPORTS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Mapa",
    halftimeLabel: "Cambio de Mapa",
    isTacticalShooter: true,
  },
  LOL: {
    id: "LOL",
    name: "League of Legends",
    shortTag: "LOL",
    category: "ESPORTS",
    description: "MOBA competitivo 5v5 por series Bo1/Bo3/Bo5 con estadísticas KDA por jugador.",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO3",
    recommendedTournamentFormat: "SWISS_STAGE",
    allowedSeriesFormats: ["BO1", "BO3", "BO5"],
    allowedEvents: ["MAP_WIN", "KILL", "DEATH", "ASSIST", "MVP_ROUND"],
    allowedScoringKeys: ["ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT"],
    defaultScoringKey: "ESPORTS_SERIES_3_0",
    defaultTieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL"],
    defaultStatisticsKey: "ESPORTS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Partida",
    halftimeLabel: "Cambio de Mapa",
    isTacticalShooter: false,
  },
  CS2: {
    id: "CS2",
    name: "Counter-Strike 2",
    shortTag: "CS2",
    category: "ESPORTS",
    description: "Shooter táctico por rondas MR12 y series de mapas con diferencial de rondas.",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO3",
    recommendedTournamentFormat: "SWISS_STAGE",
    allowedSeriesFormats: ["BO1", "BO3", "BO5"],
    allowedEvents: ["MAP_WIN", "KILL", "DEATH", "ASSIST", "MVP_ROUND"],
    allowedScoringKeys: ["ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT"],
    defaultScoringKey: "ESPORTS_SERIES_3_0",
    defaultTieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"],
    defaultStatisticsKey: "ESPORTS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Mapa",
    halftimeLabel: "Cambio de Mapa",
    isTacticalShooter: true,
  },
  EA_FC: {
    id: "EA_FC",
    name: "EA Sports FC",
    shortTag: "EAFC",
    category: "ESPORTS",
    description: "Simulador futbolístico competitivo con goles, asistencias y tarjetas.",
    legacyModality: "FOOTBALL",
    defaultSeriesFormat: "SINGLE_MATCH",
    recommendedTournamentFormat: "GROUPS_PLAYOFFS",
    allowedSeriesFormats: ["SINGLE_MATCH", "HOME_AND_AWAY", "BO1", "BO3"],
    allowedEvents: ["GOAL", "ASSIST", "YELLOW_CARD", "RED_CARD", "MVP_ROUND"],
    allowedScoringKeys: ["FOOTBALL_3_1_0", "FOOTBALL_2_1_0", "ESPORTS_SERIES_3_0"],
    defaultScoringKey: "FOOTBALL_3_1_0",
    defaultTieBreakOrder: ["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR"],
    defaultStatisticsKey: "FOOTBALL_STATS",
    allowsDraw: true,
    allowsHalftime: true,
    periodLabel: "Partido",
    halftimeLabel: "Entretiempo",
    isTacticalShooter: false,
  },
  DOTA2: {
    id: "DOTA2",
    name: "Dota 2",
    shortTag: "DOTA",
    category: "ESPORTS",
    description: "MOBA competitivo por series al mejor de 1, 3 o 5 mapas con registro KDA.",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO3",
    recommendedTournamentFormat: "DOUBLE_ELIMINATION",
    allowedSeriesFormats: ["BO1", "BO3", "BO5"],
    allowedEvents: ["MAP_WIN", "KILL", "DEATH", "ASSIST", "MVP_ROUND"],
    allowedScoringKeys: ["ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT"],
    defaultScoringKey: "ESPORTS_SERIES_3_0",
    defaultTieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL"],
    defaultStatisticsKey: "ESPORTS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Partida",
    halftimeLabel: "Cambio de Mapa",
    isTacticalShooter: false,
  },
  ROCKET_LEAGUE: {
    id: "ROCKET_LEAGUE",
    name: "Rocket League",
    shortTag: "RL",
    category: "ESPORTS",
    description: "Competencia 3v3 de autos por series Bo3/Bo5 con goles, asistencias y mapas.",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO5",
    recommendedTournamentFormat: "DOUBLE_ELIMINATION",
    allowedSeriesFormats: ["BO1", "BO3", "BO5"],
    allowedEvents: ["MAP_WIN", "GOAL", "ASSIST", "MVP_ROUND"],
    allowedScoringKeys: ["ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT"],
    defaultScoringKey: "ESPORTS_SERIES_3_0",
    defaultTieBreakOrder: ["MAP_DIFFERENTIAL", "HEAD_TO_HEAD", "GOAL_DIFFERENCE"],
    defaultStatisticsKey: "ESPORTS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Juego",
    halftimeLabel: "Cambio de Juego",
    isTacticalShooter: false,
  },
  CUSTOM_ESPORT: {
    id: "CUSTOM_ESPORT",
    name: "Otro Videojuego",
    shortTag: "ESP",
    category: "ESPORTS",
    description: "Disciplina Esports flexible configurable para cualquier título competitivo.",
    legacyModality: "SETS",
    defaultSeriesFormat: "BO3",
    recommendedTournamentFormat: "SINGLE_ELIMINATION",
    allowedSeriesFormats: ["SINGLE_MATCH", "BO1", "BO3", "BO5"],
    allowedEvents: ["MAP_WIN", "KILL", "DEATH", "ASSIST", "MVP_ROUND", "GOAL"],
    allowedScoringKeys: ["ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT", "FOOTBALL_3_1_0"],
    defaultScoringKey: "ESPORTS_SERIES_3_0",
    defaultTieBreakOrder: ["HEAD_TO_HEAD", "MAP_DIFFERENTIAL", "ROUND_DIFFERENTIAL"],
    defaultStatisticsKey: "ESPORTS_STATS",
    allowsDraw: false,
    allowsHalftime: true,
    periodLabel: "Mapa",
    halftimeLabel: "Cambio de Mapa",
    isTacticalShooter: false,
  },
};

export const ALL_DISCIPLINES: readonly DisciplineMetadata[] = Object.values(DISCIPLINE_CATALOG);

export function getDisciplineMeta(disciplineId: DisciplineId): DisciplineMetadata {
  return DISCIPLINE_CATALOG[disciplineId];
}

export function modalityToDisciplineId(modality: LegacySportModality): DisciplineId {
  switch (modality) {
    case "FOOTBALL":
      return "FOOTBALL";
    case "BASKETBALL":
      return "BASKETBALL";
    case "SETS":
      return "VOLLEYBALL_SETS";
  }
}

export function normalizeTournamentFormat(
  format: TournamentFormat | LegacyTournamentFormat
): TournamentFormat {
  switch (format) {
    case "LEAGUE":
      return "ROUND_ROBIN";
    case "KNOCKOUT":
      return "SINGLE_ELIMINATION";
    default:
      return format;
  }
}

export function getBestOfCount(seriesFormat: SeriesFormat): number {
  switch (seriesFormat) {
    case "SINGLE_MATCH":
    case "BO1":
      return 1;
    case "HOME_AND_AWAY":
      return 2;
    case "BO3":
      return 3;
    case "BO5":
      return 5;
  }
}

export const SERIES_FORMAT_LABELS: Record<SeriesFormat, string> = {
  SINGLE_MATCH: "Partido Único",
  HOME_AND_AWAY: "Ida y Vuelta",
  BO1: "Mejor de 1 (Bo1)",
  BO3: "Mejor de 3 (Bo3)",
  BO5: "Mejor de 5 (Bo5)",
};

export const TOURNAMENT_FORMAT_LABELS: Record<TournamentFormat, string> = {
  ROUND_ROBIN: "Liga (Todos contra todos)",
  SINGLE_ELIMINATION: "Eliminación Directa",
  DOUBLE_ELIMINATION: "Doble Eliminación (Upper / Lower Bracket)",
  SWISS_STAGE: "Formato Suizo (Récord W-L)",
  GROUPS_PLAYOFFS: "Fase de Grupos + Llaves Finales",
};

export const EVENT_TYPE_LABELS: Record<MatchEventType, string> = {
  GOAL: "Gol",
  ASSIST: "Asistencia",
  YELLOW_CARD: "Tarjeta Amarilla",
  RED_CARD: "Tarjeta Roja",
  POINT: "Punto",
  POINTS_2: "Canasta 2 pts",
  POINTS_3: "Triple 3 pts",
  FREE_THROW: "Tiro Libre",
  REBOUND: "Rebote",
  FOUL: "Falta",
  SET_WIN: "Set Ganado",
  ACE: "Ace",
  BLOCK: "Bloqueo",
  SET_POINT: "Punto de Set",
  MAP_WIN: "Mapa Ganado",
  KILL: "Kill",
  DEATH: "Death",
  MVP_ROUND: "MVP de Ronda",
};

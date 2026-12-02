# Historial de Cambios (CHANGELOG)

Todos los cambios relevantes de **MDGTYED** se documentan en este archivo manteniendo trazabilidad con las épicas, historias de usuario y claves del backlog (`MDGTYED-01` a `MDGTYED-28`), así como la extensión multideporte y Esports.

---

## [1.2.0] — Broadcast HUD, Logos Vectoriales SVG y Sprint 4 (`EP-04`: `MDGTYED-22` a `MDGTYED-28`)

### Diseño Broadcast / HUD y Branding Vectorial (`src/components/branding/`)
- **Skill de Diseño (`.agent/skills/mdgtyed-broadcast-ui/SKILL.md`)**: Paleta oscura Broadcast (`#090D16` / `#0F1623`, `border-white/10`), acentos dinámicos por disciplina, tipografía `tabular-nums`, cero emojis e indicadores vivos `[Builder]`, `[State]`, `[Strategy]`.
- **`DisciplineLogo.tsx` y `TeamCrest.tsx`**: Emblemas SVG vectoriales por disciplina y escudos configurables (`shield`, `hexagon`, `wing`, `crest`) con `tag`, `primaryColor` y `secondaryColor`.
- **Asistente y Brackets**: Selector de *Map Pool* / tiempos por disciplina, personalización visual de equipos con autocompletado de prueba (`TournamentWizard`), y líneas conectoras SVG en brackets (`BracketView`).

### Sprint 4 — Cierre, RBAC, Rosters y Exportación
- **MDGTYED-22 (RF-16)**: Corrección autorizada de resultados oficiales en partidos finalizados con justificación obligatoria, recálculo sin duplicación y registro en auditoría.
- **MDGTYED-23 (RF-17)**: Cierre definitivo del torneo con celebración `canvas-confetti` y **Podio Oficial (1°, 2° y 3° lugar)**.
- **MDGTYED-24 / RNF-08 (RBAC)**: Control estricto de permisos por rol (`ORGANIZER`, `REFEREE`, `SPECTATOR`), pestaña **Equipos y Rosters** (`ParticipantService.addOrUpdateRosterPlayer`) y exportación en **CSV**, **JSON** e impresión **PDF**.
- **MDGTYED-25 a MDGTYED-28**: Ampliación de pruebas (`tests/unit/esports_multidiscipline.test.ts` — 25 pruebas en verde) y entrega final.

---

## [1.1.0] — Extensión Multideporte y Esports (`Builder`, `State`, `Strategy`)

### Capa de Dominio (`src/domain/`)
- **Catálogo Multidisciplina (`Discipline.ts`, `types.ts`)**: Soporte para deportes tradicionales (`FOOTBALL`, `BASKETBALL`, `VOLLEYBALL_SETS`) y Esports (`VALORANT`, `LOL`, `CS2`, `EA_FC`, `DOTA2`, `ROCKET_LEAGUE`, `CUSTOM_ESPORT`), formatos de serie (`SINGLE_MATCH`, `HOME_AND_AWAY`, `BO1`, `BO3`, `BO5`) y formatos competitivos (`ROUND_ROBIN`, `SINGLE_ELIMINATION`, `DOUBLE_ELIMINATION`, `SWISS_STAGE`, `GROUPS_PLAYOFFS`).
- **Entidades (`Match.ts`, `MatchEvent.ts`, `Tournament.ts`, `TournamentRules.ts`)**: Soporte para parciales/mapas/sets (`periods`), eventos específicos por disciplina (`MAP_WIN`, `KILL`, `DEATH`, `ASSIST`, `MVP_ROUND`, `POINTS_2`, `POINTS_3`, `FREE_THROW`, `REBOUND`, `SET_WIN`, `ACE`, `BLOCK`, etc.) y enlaces de progresión de llaves (`nextWinnerMatchId`, `nextLoserMatchId`, `bracketSide`).
- **Builder (`ITournamentBuilder.ts`, `TournamentBuilder.ts`, `TournamentConfigValidator.ts`)**: Construcción fluida completa (`setBasicInfo`, `setDiscipline`, `setFormat`, `setScoringStrategy`, `setTieBreakStrategies`, `setStatisticsStrategy`, `addInitialParticipants`) y validación tipada por campo (`TournamentConfigurationError`).
- **Strategy**: Nueva estrategia `EsportsSeriesScoringStrategy` (`ESPORTS_SERIES_3_0` y `ESPORTS_MAP_SPLIT`), criterios de desempate `MapDifferentialStrategy` y `RoundDifferentialStrategy`, y estrategias estadísticas con cálculo de **KDA** (`(Kills + Assists) / Math.max(1, Deaths)`).
- **Fixtures (`src/domain/fixture/`)**: Nuevos generadores `DoubleEliminationGenerator` (Upper Bracket, Lower Bracket y Grand Final estilo VCT) y `SwissStageGenerator` (emparejamiento dinámico W-L sin rematches), además de `SingleEliminationGenerator` y `GroupStagePlayoffsGenerator`.

### Aplicación, Persistencia e Interfaz Next.js
- **Servicios (`TournamentService`, `ParticipantService`, `MatchExecutionService`, `ScoreService`, `StandingsEngine`)**: Carga rápida de rosters de prueba (`seedDemoParticipants`), avance automático de ganadores y caída de perdedores en Doble Eliminación, y emparejamiento suizo por rondas.
- **Persistencia (`LocalStorageRepositories`, `SeedDataInitializer`)**: Persistencia automática en `localStorage` con fallback en memoria y precarga de *Copa Universitaria de Fútbol 2026* y *VCT Masters Kickoff — Valorant*.
- **UI Next.js (`src/app/`)**: Dashboard oscuro competitivo (`/`), asistente interactivo de 5 pasos (`/torneos/crear`), centro de gestión (`/torneos/[id]`), vista gráfica de brackets estilo VCT (`BracketView`), planillero en vivo con parciales/mapas (`MatchControlPanel`) y ranking KDA (`StatisticsPanel`).
- **Pruebas (`tests/unit/esports_multidiscipline.test.ts`)**: Cobertura de Esports `Bo3`, `DoubleEliminationGenerator`, `SwissStageGenerator` y cálculo de `KDA`.

---

## [1.0.0] — Sprints 1, 2, 3 y Base de Validación

### Sprint 1 — Arquitectura y Patrón Builder (`EP-01`: `MDGTYED-01` a `MDGTYED-07`)
- **MDGTYED-01**: Inicialización de Next.js (App Router), TypeScript estricto (`strict: true`), Tailwind CSS, ESLint y Vitest con separación en 4 capas (`domain`, `application`, `infrastructure`, `app`).
- **MDGTYED-02**: Modelado de entidades centrales (`Tournament`, `Match`, `Participant`, `Player`, `TournamentRules`, `MatchEvent`) y jerarquía de errores de dominio.
- **MDGTYED-03**: Implementación de `ITournamentBuilder` y `TournamentBuilder` con encadenamiento fluido para modalidad, formato, capacidad, fases, puntuación y desempate.
- **MDGTYED-04**: Implementación de `TournamentConfigValidator` para rechazar configuraciones incompletas o incompatibles antes de construir.
- **MDGTYED-05**: Desarrollo del asistente progresivo `TournamentWizard` en Next.js conservando datos compatibles al navegar entre etapas.
- **MDGTYED-06**: Implementación de `ParticipantService`, repositorios en memoria con serialización (`InMemoryTournamentRepository`) y control de apertura/cierre de inscripciones sin duplicados ni exceso de capacidad.
- **MDGTYED-07**: Pruebas unitarias de creación y validación (`CP-01` a `CP-04`).

### Sprint 2 — Motor de Competición y Patrón State (`EP-02`: `MDGTYED-08` a `MDGTYED-14`)
- **MDGTYED-09 / MDGTYED-10**: Generadores de fixture `RoundRobinGenerator`, `KnockoutGenerator` (con BYEs automáticos) y `GroupStageGenerator` (grupos + playoffs).
- **MDGTYED-11**: Implementación de máquinas de estado `ITournamentState` (`DraftState`, `RegistrationOpenState`, `InProgressTournamentState`, `PausedTournamentState`, `FinalizedTournamentState`) e `IMatchState` (`ScheduledMatchState`, `LiveMatchState`, `HalftimeMatchState`, `SuspendedMatchState` con `recover()`, `FinishedMatchState`).
- **MDGTYED-12 / MDGTYED-13**: Implementación de `ScoreService` (marcadores provisionales vs. oficiales, rechazo de negativos y corrección autorizada) y `EventService` (validación de modalidad y pertenencia de jugador).
- **MDGTYED-14**: Integración del panel operativo `MatchControlPanel` y verificación de transiciones y concurrencia optimista (`CP-05`, `CP-06`, `CP-12`, `CP-13`, `CP-15`, `CP-16`).

### Sprint 3 — Motor Estadístico y Patrón Strategy (`EP-03`: `MDGTYED-15` a `MDGTYED-21`)
- **MDGTYED-15**: Estrategias de puntuación `FootballScoringStrategy` (3-1-0 y 2-1-0), `BasketballScoringStrategy` (2-1) y `SetScoringStrategy` (3-2-1-0).
- **MDGTYED-16**: Estrategias de desempate encadenables: `GoalDifferenceStrategy`, `HeadToHeadStrategy` (mini-tabla interna en empates múltiples), `GoalsForStrategy` y `FairPlayStrategy`.
- **MDGTYED-17**: Implementación de `RulesService` y `StrategyRegistry` con vista previa de impacto, bloqueo ante alteración de eliminatorias iniciadas, rollback ante fallo y auditoría.
- **MDGTYED-18 / MDGTYED-19 / MDGTYED-20**: Implementación de `StandingsEngine`, `TeamStatisticsStrategy` y `PlayerStatisticsStrategy` (distinguiendo `null`/`N/D` de `0`).
- **MDGTYED-21**: Desarrollo del portal de posiciones `StandingsTable` con tabla responsiva accesible, estadísticas colectivas/individuales, control de publicación para espectadores y auditoría (`AuditLogService` + `InMemoryAuditRepository`), cubriendo `CP-07` a `CP-11`, `CP-14`, `CP-17` y `CP-18`.

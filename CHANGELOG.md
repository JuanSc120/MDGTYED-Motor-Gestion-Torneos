# Historial de Cambios (CHANGELOG)

Todos los cambios relevantes de **MDGTYED** se documentan en este archivo manteniendo trazabilidad con las épicas, historias de usuario y claves del backlog (`MDGTYED-01` a `MDGTYED-28`).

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

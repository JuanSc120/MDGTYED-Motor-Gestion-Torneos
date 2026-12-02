# MDGTYED — Motor de Gestión de Torneos y Estadísticas Deportivas (Multideporte y Esports)

> **Autor:** Juan Sebastián Carvajal Sierra  
> **Programa:** Ingeniería de Software — Diseño de Software  
> **Institución:** Institución Universitaria de Colombia  
> **Periodo:** Noviembre–Diciembre 2026  
> **Documento Base:** [Especificación de Requisitos de Software (SRS)](./docs/srs/MDGTYED_SRS_Actualizado.docx)

---

## Descripción del Proyecto

**MDGTYED** es una plataforma web modular desarrollada en **TypeScript estricto** y **Next.js (App Router)** para configurar, ejecutar y visualizar competiciones **multideporte tradicional** (Fútbol, Baloncesto, Voleibol/Sets) y de **Esports / videojuegos competitivos** (Valorant, League of Legends, Counter-Strike 2, EA Sports FC, Dota 2, Rocket League y disciplinas personalizadas).

Soporta formatos de **Liga (Round Robin)**, **Eliminación Directa**, **Doble Eliminación estilo VCT (Upper Bracket + Lower Bracket + Grand Final)**, **Formato Suizo (W-L)** y **Fase de Grupos + Llaves Finales**, con series **Partido Único**, **Ida y Vuelta**, **Bo1**, **Bo3** y **Bo5**.

El motor desacopla completamente las reglas de negocio de la interfaz gráfica mediante **Clean Architecture** en 4 capas y la aplicación rigurosa de tres patrones de diseño GoF: **Builder**, **State** y **Strategy**.

---

## Arquitectura de 4 Capas

```text
src/
├── domain/                  # Capa de Dominio (entidades, reglas puras y patrones GoF)
│   ├── entities/            # Discipline, Tournament, Match, Participant, Player, TournamentRules, MatchEvent
│   ├── errors/              # DomainError, ValidationError, TournamentConfigurationError, InvalidStateTransitionError, ConcurrencyConflictError
│   ├── builder/             # ITournamentBuilder, TournamentBuilder, TournamentConfigValidator
│   ├── state/
│   │   ├── tournament/      # ITournamentState, DraftState, RegistrationOpenState, InProgress, Paused, Finalized
│   │   └── match/           # IMatchState, Scheduled, Live, Halftime, Suspended (con previousState), Finished
│   ├── strategy/
│   │   ├── scoring/         # IScoringStrategy, FootballScoringStrategy, BasketballScoringStrategy, SetScoringStrategy, EsportsSeriesScoringStrategy
│   │   ├── tiebreak/        # ITieBreakStrategy, GoalDifference, HeadToHead, GoalsFor, FairPlay, MapDifferential, RoundDifferential
│   │   └── statistics/      # IStatisticsStrategy, TeamStatisticsStrategy, PlayerStatisticsStrategy (incluye KDA), DisciplineStatisticsStrategies
│   └── fixture/             # IFixtureGenerator, RoundRobinGenerator, SingleEliminationGenerator, DoubleEliminationGenerator, SwissStageGenerator, GroupStagePlayoffsGenerator
├── application/             # Capa de Aplicación (casos de uso, autorización, auditoría y recálculo)
│   └── services/            # TournamentService, ParticipantService, MatchExecutionService, ScoreService, EventService, RulesService, StandingsEngine, AuditLogService
├── infrastructure/          # Capa de Infraestructura (repositorios, persistencia localStorage, seed y contenedor)
│   ├── repositories/        # InMemoryTournamentRepository, InMemoryAuditRepository, LocalStorageRepositories
│   ├── SeedDataInitializer.ts
│   └── MdgtyedContainer.ts
└── app/                     # Capa de Presentación (Next.js App Router + Tailwind CSS)
    ├── api/engine/          # Endpoint de validación y ejecución en servidor
    ├── components/          # Navbar, TournamentWizard (5 pasos), BracketView (VCT), MatchControlPanel, StandingsTable, StatisticsPanel
    ├── torneos/
    │   ├── crear/page.tsx   # Asistente interactivo de 5 pasos
    │   └── [id]/page.tsx    # Centro de gestión, planillero en vivo, tabla, estadísticas y auditoría
    └── page.tsx             # Dashboard principal multideporte y Esports
```

---

## Patrones de Diseño Aplicados

1. **Builder (`src/domain/builder/`)**:
   - `TournamentBuilder` implementa construcción fluida paso a paso (`setBasicInfo`, `setDiscipline`, `setFormat`, `setScoringStrategy`, `setTieBreakStrategies`, `setStatisticsStrategy`, `addInitialParticipants`, `build()`).
   - `TournamentConfigValidator` valida coherencia estructural entre disciplina, capacidad mínima, múltiplos válidos en grupos, formato de serie (`BO1`/`BO3`/`BO5`/`SINGLE_MATCH`/`HOME_AND_AWAY`) y compatibilidad de estrategias antes de instanciar en `DraftState`.
2. **State (`src/domain/state/`)**:
   - **Torneo (`ITournamentState`)**: controla transiciones válidas entre `DraftState`, `RegistrationOpenState` (con indicador independiente de apertura/cierre de inscripciones), `InProgressTournamentState`, `PausedTournamentState` (bloquea operaciones deportivas sobre partidos) y `FinalizedTournamentState` (estado terminal inmutable).
   - **Partido (`IMatchState`)**: controla `ScheduledMatchState`, `LiveMatchState`, `HalftimeMatchState` (descanso / cambio de mapa), `SuspendedMatchState` (conserva `previousState` para restaurarlo con `recover()`) y `FinishedMatchState`.
3. **Strategy (`src/domain/strategy/`)**:
   - **Puntuación (`IScoringStrategy`)**: `FootballScoringStrategy` (`3-1-0` y `2-1-0`), `BasketballScoringStrategy` (`2-1-0`), `SetScoringStrategy` (`3-2-1-0`) y `EsportsSeriesScoringStrategy` (por serie ganada `3-0` o reparto por mapas `3-2-1-0`).
   - **Desempate (`ITieBreakStrategy`)**: cadena ordenada configurable (`GoalDifferenceStrategy`, `HeadToHeadStrategy`, `GoalsForStrategy`, `FairPlayStrategy`, `MapDifferentialStrategy`, `RoundDifferentialStrategy`) con detección explícita de empates no resueltos.
   - **Estadísticas (`IStatisticsStrategy`)**: métricas colectivas e individuales por disciplina (Goles/Tarjetas en Fútbol, Puntos 2/3/TL/Rebotes en Baloncesto, Sets/Aces/Bloqueos en Voleibol y Mapas/Rondas/**KDA** en Esports), diferenciando `null` (`N/D`) de cero (`0`).
   - `RulesService` permite cambio dinámico en tiempo de ejecución con vista previa de impacto, validación de eliminatorias iniciadas, **rollback automático** ante fallo y auditoría.

---

## Persistencia y Datos Iniciales (`SeedDataInitializer`)

El frontend utiliza `LocalStorageTournamentRepository` y `LocalStorageAuditRepository` (con fallback automático en memoria para SSR y pruebas). Si no existen datos previos, `SeedDataInitializer` precarga dos torneos de demostración listos para operar:
1. **Copa Universitaria de Fútbol 2026** (Fútbol · Liga · En Curso · partidos jugados y tabla activa).
2. **VCT Masters Kickoff — Valorant** (Esports · Doble Eliminación Bo3 · En Curso · Upper Bracket, Lower Bracket, Grand Final y estadísticas KDA).

---

## Modelado UML

El documento completo de especificación se encuentra en [`./docs/srs/MDGTYED_SRS_Actualizado.docx`](./docs/srs/MDGTYED_SRS_Actualizado.docx).

### Diagramas de Casos de Uso por Actor (`./docs/uml/`)

| Organizador / Administrador | Planillero / Árbitro | Espectador / Participante |
| :---: | :---: | :---: |
| ![Casos de Uso Organizador](./docs/uml/4.2.1_organizador.png) | ![Casos de Uso Planillero](./docs/uml/4.2.2_planillero.png) | ![Casos de Uso Espectador](./docs/uml/4.2.3_espectador.png) |

---

## Instalación, Ejecución y Pruebas

### Requisitos previos
- Node.js 20+ y npm

### Instalación
```bash
npm install
```

### Ejecución en desarrollo
```bash
npm run dev
```
Abrir `http://localhost:3000` en el navegador.

### Pruebas automatizadas (`CP-01` a `CP-18` + Esports) y compilación
```bash
npm test
npm run typecheck
npm run lint
npm run build
```

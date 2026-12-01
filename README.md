# MDGTYED — Motor de Gestión de Torneos y Estadísticas Deportivas

> **Autor:** Juan Sebastián Carvajal Sierra  
> **Programa:** Ingeniería de Software — Diseño de Software  
> **Institución:** Institución Universitaria de Colombia  
> **Periodo:** Noviembre–Diciembre 2026  
> **Documento Base:** [Especificación de Requisitos de Software (SRS)](./docs/srs/MDGTYED_SRS_Actualizado.docx)

---

## Descripción del Proyecto

**MDGTYED** es una plataforma web modular desarrollada en **TypeScript estricto** y **Next.js (App Router)** para configurar, ejecutar y consolidar competiciones deportivas (Fútbol, Baloncesto y modalidades por Sets) en formatos de **Liga**, **Eliminación Directa** y **Fase de Grupos + Playoffs**.

El motor desacopla completamente las reglas de negocio deportivas de la interfaz gráfica mediante **Clean Architecture** en 4 capas y la aplicación rigurosa de tres patrones de diseño GoF: **Builder**, **State** y **Strategy**.

---

## Arquitectura de 4 Capas

```text
src/
├── domain/                  # Capa de Dominio (entidades, reglas puras y patrones GoF)
│   ├── entities/            # Tournament, Match, Participant, Player, TournamentRules, MatchEvent
│   ├── errors/              # DomainError, ValidationError, InvalidStateTransitionError, ConcurrencyConflictError
│   ├── builder/             # ITournamentBuilder, TournamentBuilder, TournamentConfigValidator
│   ├── state/
│   │   ├── tournament/      # ITournamentState, DraftState, RegistrationOpenState, InProgress, Paused, Finalized
│   │   └── match/           # IMatchState, Scheduled, Live, Halftime, Suspended (con previousState), Finished
│   ├── strategy/
│   │   ├── scoring/         # IScoringStrategy, FootballScoringStrategy, BasketballScoringStrategy, SetScoringStrategy
│   │   ├── tiebreak/        # ITieBreakStrategy, GoalDifference, HeadToHead, GoalsFor, FairPlay
│   │   └── statistics/      # IStatisticsStrategy, TeamStatisticsStrategy, PlayerStatisticsStrategy
│   └── fixture/             # IFixtureGenerator, RoundRobinGenerator, KnockoutGenerator, GroupStageGenerator
├── application/             # Capa de Aplicación (casos de uso, autorización, auditoría y recálculo)
│   └── services/            # ParticipantService, ScoreService, EventService, RulesService, StandingsEngine, AuditLogService
├── infrastructure/          # Capa de Infraestructura (repositorios, serialización y contenedor)
│   └── repositories/        # InMemoryTournamentRepository, InMemoryAuditRepository
└── app/                     # Capa de Presentación (Next.js App Router + Tailwind CSS)
    ├── api/engine/          # Endpoint de validación y ejecución en servidor
    ├── components/          # TournamentWizard, MatchControlPanel, StandingsTable
    └── page.tsx             # Portal unificado por roles (Organizador, Árbitro, Espectador)
```

---

## Patrones de Diseño Aplicados

1. **Builder (`src/domain/builder/`)**:
   - `TournamentBuilder` implementa encadenamiento fluido (`setName`, `setModality`, `setFormat`, `setCapacity`, `setPhases`, `setScoringStrategy`, `setTieBreakOrder`, `build()`).
   - `TournamentConfigValidator` valida integridad estructural y compatibilidad entre modalidad, fases y estrategias antes de instanciar un torneo en estado `DRAFT`.
2. **State (`src/domain/state/`)**:
   - **Torneo (`ITournamentState`)**: controla transiciones válidas entre `DraftState`, `RegistrationOpenState` (con indicador independiente de apertura/cierre de inscripciones), `InProgressTournamentState`, `PausedTournamentState` (bloquea operaciones deportivas sobre partidos) y `FinalizedTournamentState` (estado terminal inmutable).
   - **Partido (`IMatchState`)**: controla `ScheduledMatchState`, `LiveMatchState`, `HalftimeMatchState`, `SuspendedMatchState` (conserva `previousState` para restaurarlo con `recover()`) y `FinishedMatchState`.
3. **Strategy (`src/domain/strategy/`)**:
   - **Puntuación (`IScoringStrategy`)**: algoritmos intercambiables para Fútbol (`3-1-0` y `2-1-0`), Baloncesto (`2-1`) y Sets (`3-2-1-0`).
   - **Desempate (`ITieBreakStrategy`)**: cadena ordenada configurable (`GoalDifferenceStrategy`, `HeadToHeadStrategy`, `GoalsForStrategy`, `FairPlayStrategy`) con detección explícita de empates no resueltos.
   - **Estadísticas (`IStatisticsStrategy`)**: métricas colectivas e individuales por modalidad, diferenciando datos no disponibles (`null` / `N/D`) de cero (`0`).
   - `RulesService` permite cambio dinámico en tiempo de ejecución con vista previa, validación de eliminatorias iniciadas y **rollback automático** si ocurre un fallo durante el recálculo.

---

## Modelado UML

El documento completo de especificación se encuentra en [`./docs/srs/MDGTYED_SRS_Actualizado.docx`](./docs/srs/MDGTYED_SRS_Actualizado.docx).

### Diagramas de Casos de Uso por Actor (`./docs/uml/`)

| Organizador / Administrador | Planillero / Árbitro | Espectador / Participante |
| :---: | :---: | :---: |
| ![Casos de Uso Organizador](./docs/uml/4.2.1_organizador.png) | ![Casos de Uso Planillero](./docs/uml/4.2.2_planillero.png) | ![Casos de Uso Espectador](./docs/uml/4.2.3_espectador.png) |

### Diagramas de Casos de Uso Extendidos (`CU-01` a `CU-06`)

- **CU-01 Configurar y construir torneo:**  
  ![CU-01](./docs/uml/4.3.1_cu01.png)
- **CU-02 Gestionar inscripciones y apertura de torneo:**  
  ![CU-02](./docs/uml/4.3.2_cu02.png)
- **CU-03 Gestionar ciclo de vida y resultados de partido:**  
  ![CU-03](./docs/uml/4.3.3_cu03.png)
- **CU-04 Configurar y aplicar estrategias de puntuación y desempate:**  
  ![CU-04](./docs/uml/4.3.4_cu04.png)
- **CU-05 Consultar tabla de posiciones y estadísticas:**  
  ![CU-05](./docs/uml/4.3.5_cu05.png)
- **CU-06 Finalizar y auditar torneo:**  
  ![CU-06](./docs/uml/4.3.6_cu06.png)

### Diagramas Estructurales y de Comportamiento (Sección 4.4)

> Nota: Los archivos PNG `4.4.1_diagrama_clases.png`, `4.4.2_estados_torneo.png` y `4.4.3_estados_partido.png` aún no fueron exportados en `./docs/uml/`, por lo que se documentan directamente en formato Mermaid con fidelidad exacta a la implementación.

#### 4.4.1 Diagrama de Clases (Núcleo Dominio y Patrones)

```mermaid
classDiagram
  class TournamentBuilder {
    +setName(name)
    +setModality(modality)
    +setFormat(format)
    +setCapacity(min, max)
    +setPhases(phases)
    +setScoringStrategy(key)
    +setTieBreakOrder(order)
    +build() Tournament
  }
  class Tournament {
    +id: string
    +name: string
    +modality: SportModality
    +format: TournamentFormat
    +version: number
    +openRegistration()
    +closeRegistration()
    +startTournament()
    +pauseTournament()
    +resumeTournament()
    +finalizeTournament()
  }
  class ITournamentState {
    <<interface>>
    +canOperateMatches() boolean
    +openRegistration(t)
    +closeRegistration(t)
    +startTournament(t)
    +pauseTournament(t)
    +finalizeTournament(t)
  }
  class Match {
    +id: string
    +score: MatchScore
    +start(t)
    +halftime(t)
    +resume(t)
    +suspend(reason)
    +recover(t)
    +finish(t)
  }
  class IMatchState {
    <<interface>>
    +start(m, t)
    +halftime(m, t)
    +resume(m, t)
    +suspend(m, reason)
    +recover(m, t)
    +finish(m, t)
  }
  class IScoringStrategy {
    <<interface>>
    +calculateMatchPoints(m)
  }
  class ITieBreakStrategy {
    <<interface>>
    +compare(a, b, ctx) number
  }
  TournamentBuilder ..> Tournament : construye
  Tournament --> ITournamentState : delega ciclo de vida
  Tournament "1" *-- "*" Match : contiene
  Match --> IMatchState : delega operación
  Tournament --> IScoringStrategy : aplica
  Tournament --> ITieBreakStrategy : ordena desempate
```

#### 4.4.2 Máquina de Estados del Torneo

```mermaid
stateDiagram-v2
  [*] --> DRAFT : build()
  DRAFT --> REGISTRATION_OPEN : openRegistration()
  REGISTRATION_OPEN --> REGISTRATION_OPEN : closeRegistration() / reopenRegistration()
  REGISTRATION_OPEN --> IN_PROGRESS : startTournament() [inscripciones cerradas y fixture válido]
  IN_PROGRESS --> PAUSED : pauseTournament()
  PAUSED --> IN_PROGRESS : resumeTournament()
  IN_PROGRESS --> FINALIZED : finalizeTournament() [partidos finalizados]
  FINALIZED --> [*]
```

#### 4.4.3 Máquina de Estados del Partido

```mermaid
stateDiagram-v2
  [*] --> SCHEDULED : fixture generado
  SCHEDULED --> LIVE : start() [torneo En Curso]
  SCHEDULED --> SUSPENDED : suspend(motivo)
  LIVE --> HALFTIME : halftime() [modalidad con descanso]
  HALFTIME --> LIVE : resume()
  LIVE --> SUSPENDED : suspend(motivo)
  HALFTIME --> SUSPENDED : suspend(motivo)
  SUSPENDED --> SCHEDULED : recover() [previo Programado]
  SUSPENDED --> LIVE : recover() [previo En Vivo]
  SUSPENDED --> HALFTIME : recover() [previo Entretiempo]
  LIVE --> FINISHED : finish() [marcador oficial válido]
  FINISHED --> [*]
```

---

## Planificación de Sprints (`MDGTYED-01` a `MDGTYED-28`)

| Sprint | Enfoque | Claves | Horas | Story Points |
| :--- | :--- | :--- | :---: | :---: |
| **Sprint 1** | Arquitectura base y patrón **Builder** | `MDGTYED-01` a `MDGTYED-07` | 40 h | 25 SP |
| **Sprint 2** | Motor de competición y patrón **State** | `MDGTYED-08` a `MDGTYED-14` | 40 h | 27 SP |
| **Sprint 3** | Motor estadístico y patrón **Strategy** | `MDGTYED-15` a `MDGTYED-21` | 40 h | 29 SP |
| **Sprint 4** | Validación, auditoría y entrega del MVP | `MDGTYED-22` a `MDGTYED-28` | 40 h | 25 SP |
| **Total** | **Desarrollo del MVP MDGTYED** | **28 actividades** | **160 h** | **106 SP** |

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

### Pruebas automatizadas (`CP-01` a `CP-18`) y compilación
```bash
npm test
npm run typecheck
npm run lint
npm run build
```

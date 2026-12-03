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

## Persistencia SQLite (Prisma), Modelo SaaS Abierto y Datos Iniciales

El proyecto persiste usuarios, códigos OTP 2FA, torneos, staff delegado por torneo y auditoría en **SQLite** mediante **Prisma ORM** (`prisma/schema.prisma`: modelos `User`, `VerificationCode`, `TournamentRecord`, `TournamentStaff`, `AuditLogRecord`), manteniendo `src/domain/` completamente puro sin dependencias externas.

### Modelo de Seguridad y Roles (RBAC + Propiedad por Torneo)

| Nivel / Rol | Alcance y Permisos |
| :--- | :--- |
| **`ADMIN` (Administrador Único)** | Configurado exclusivamente en `.env` (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD`). Único con acceso al panel global `/admin` y gestión completa de usuarios y auditoría. |
| **`USER` (Registro Público Libre)** | Cualquier persona registrada (con 2FA OTP real) recibe rol global `USER` y puede crear sus propios torneos libremente sin permisos globales sobre `/admin`. |
| **`OWNER` (Propietario del Torneo)** | Creador de un torneo (`ownerId`). Tiene control total sobre ese torneo (llaves, reglas Strategy, participantes, publicación, eliminación e invitación de planilleros). |
| **`SCOREKEEPER` (Staff por Torneo)** | Delegado en `TournamentStaff` mediante correo por el propietario de un torneo. Solo puede operar partidos (`START_MATCH`, marcadores, eventos en vivo) dentro de ese torneo; recibe `403 Forbidden` en reglas o estructura. |
| **`SPECTATOR` (Visitante / Tercero)** | Consulta pública de solo lectura sobre torneos publicados, brackets, tablas y estadísticas. |

Si la tabla `TournamentRecord` está vacía, `prisma/seed.ts` (`npx prisma db seed`) siembra al único administrador configurado en `.env` y precarga 2 torneos abiertos de ejemplo:
1. **Liga Abierta de Fútbol 2026** (Fútbol · Liga · En Curso · partidos jugados y tabla activa).
2. **VCT Community Kickoff — Valorant** (Esports · Doble Eliminación Bo3 · En Curso · Upper Bracket, Lower Bracket, Grand Final y estadísticas KDA).

---

## Modelado UML

El documento completo de especificación se encuentra en [`./docs/srs/MDGTYED_SRS_Actualizado.docx`](./docs/srs/MDGTYED_SRS_Actualizado.docx).

### Diagramas de Casos de Uso por Actor (`./docs/uml/`)

| Organizador / Administrador | Planillero / Árbitro | Espectador / Participante |
| :---: | :---: | :---: |
| ![Casos de Uso Organizador](./docs/uml/4.2.1_organizador.png) | ![Casos de Uso Planillero](./docs/uml/4.2.2_planillero.png) | ![Casos de Uso Espectador](./docs/uml/4.2.3_espectador.png) |

---

## Configuración `.env`, Base de Datos y Ejecución

### Requisitos previos
- Node.js 20+ y npm

### 1. Variables de entorno (`.env`)
Copia `.env.example` a `.env` (nunca subas `.env` ni credenciales reales al repositorio):

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="genera-un-secreto-aleatorio-seguro"
ADMIN_NAME="Administrador MDGTYED"
ADMIN_EMAIL=""
ADMIN_INITIAL_PASSWORD=""
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="tu-correo@gmail.com"
SMTP_PASS="tu-app-password-gmail"
SMTP_FROM="MDGTYED Torneos <tu-correo@gmail.com>"
```

> **Correo 2FA (Gmail SMTP + Respaldo Ethereal):** Cuando `SMTP_USER` y `SMTP_PASS` están configurados con una App Password de Gmail, el sistema envía códigos OTP reales de 6 dígitos por SMTP SSL (puerto `465`). Si la red local bloquea la salida SMTP, `EmailService` activa automáticamente una cuenta temporal en Ethereal e imprime la URL de vista previa y el código en consola.

### 2. Instalación, migración y seed
```bash
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
```

### 3. Ejecución en desarrollo y visor de base de datos
```bash
# Abrir aplicación web en http://localhost:3000
npm run dev

# Abrir visor visual de tablas SQLite (User, VerificationCode, TournamentRecord, AuditLogRecord)
npx prisma studio
```

### 4. Pruebas automatizadas, verificación E2E y compilación
```bash
npm test
npm run typecheck
npm run lint
npm run build
npx tsx scripts/verify-e2e.ts
```

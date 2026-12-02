---
name: mdgtyed-broadcast-ui
description: >
  Guía de diseño Broadcast / HUD competitiva para MDGTYED (inspirada en VLR.gg y Sofascore).
  Define paleta oscura, acentos dinámicos por disciplina, iconografía SVG vectorial sin emojis,
  tipografía tabular y micro-badges vivos de patrones GoF.
---

# MDGTYED Broadcast UI Design System

Reglas obligatorias para toda la interfaz de usuario en `src/app/` y `src/components/`:

## 1. Cero Emojis en la Interfaz
- **Prohibido** usar emojis Unicode (`⚽`, `🏀`, `🎮`, `🏆`, `⚙️`, etc.) en componentes, botones, badges, etiquetas o encabezados.
- Usa **exclusivamente**:
  - Componentes SVG vectoriales propios en `src/components/branding/`: `DisciplineLogo` y `TeamCrest`.
  - Iconografía lineal consistente de `lucide-react`.

## 2. Estética Broadcast / HUD
- **Fondo base:** `#090D16`
- **Paneles elevados:** `#0F1623` con bordes sutiles `border-white/10` (`1px solid rgba(255, 255, 255, 0.10)`).
- **Superficies interactivas / cards internas:** `#131B2E` con hover `border-white/20`.
- **Tipografía numérica:** Todas las tablas, marcadores, cronómetros, estadísticas, seeds y rondas deben llevar `tabular-nums` (`font-variant-numeric: tabular-nums`).
- **Acentos dinámicos por disciplina activa:**
  - `VALORANT`: `#FF4655`
  - `LOL`: `#C89B3C`
  - `CS2`: `#DE9B35`
  - `EA_FC`: `#00E575`
  - `DOTA2`: `#E34234`
  - `ROCKET_LEAGUE`: `#0088FF`
  - `FOOTBALL`: `#10B981`
  - `BASKETBALL`: `#F97316`
  - `VOLLEYBALL_SETS`: `#38BDF8`
  - `CUSTOM_ESPORT`: `#8B5CF6`

## 3. Indicadores Vivos de Arquitectura GoF
- Incluye micro-badges discretos y elegantes en los puntos clave donde actúa cada patrón de diseño para demostración académica, con tooltip explicativo (`title`):
  - `[Builder]`: Creación paso a paso en `TournamentWizard` y validación de configuración.
  - `[State]`: Transiciones de ciclo de vida del torneo y estados de partidos (`MatchControlPanel`, barra de progreso y botones de transición).
  - `[Strategy]`: Selección/cambio dinámico de puntuación, desempate y cálculo estadístico (`StandingsTable`, `StatisticsPanel`).
  - `[Patrón State + Strategy]`: Registro de marcadores y eventos en el Planillero en Vivo.

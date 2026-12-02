"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Gamepad2,
  Map as MapIcon,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { TournamentConfigValidator } from "@/domain/builder/TournamentConfigValidator";
import { CrestStyle, Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  ALL_DISCIPLINES,
  DISCIPLINE_CATALOG,
  DISCIPLINE_MAP_POOLS,
  DisciplineCategory,
  DisciplineId,
  DisciplineRuntimeConfig,
  SERIES_FORMAT_LABELS,
  ScoringStrategyKey,
  SeriesFormat,
  TOURNAMENT_FORMAT_LABELS,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
  UserRole,
  getBestOfCount,
} from "@/domain/entities/types";
import { MdgtyedContainer } from "@/infrastructure/MdgtyedContainer";
import {
  DISCIPLINE_ACCENT_HEX,
  DisciplineLogo,
} from "@/components/branding/DisciplineLogo";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { TeamCrest } from "@/components/branding/TeamCrest";
import { SCORING_DETAILS, TIEBREAK_LABELS } from "./types";

interface DraftParticipantItem {
  id: string;
  name: string;
  shortName: string;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
  players: string[];
}

interface TournamentWizardProps {
  container: MdgtyedContainer;
  role: UserRole;
}

const STEPS = [
  { id: "discipline", label: "1. Disciplina" },
  { id: "format", label: "2. Formato y Parámetros" },
  { id: "rules", label: "3. Reglas (Strategy)" },
  { id: "participants", label: "4. Equipos y Escudos" },
  { id: "review", label: "5. Construcción (Builder)" },
] as const;

const PRESET_CAPACITIES = [4, 8, 16, 32] as const;

const CREST_STYLE_LABELS: Record<CrestStyle, string> = {
  shield: "Escudo Clásico",
  hexagon: "Hexágono Esports",
  wing: "Alas Pro",
  crest: "Blasón Dividido",
};

const ALL_TIEBREAK_KEYS: TieBreakStrategyKey[] = [
  "HEAD_TO_HEAD",
  "GOAL_DIFFERENCE",
  "GOALS_FOR",
  "MAP_DIFFERENTIAL",
  "ROUND_DIFFERENTIAL",
  "FAIR_PLAY",
];

const DEMO_ESPORT_PRESETS: Array<{
  name: string;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
}> = [
  { name: "Leviatán", tag: "LEV", primaryColor: "#0EA5E9", secondaryColor: "#0F172A", crestStyle: "wing" },
  { name: "KRÜ Esports", tag: "KRU", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "hexagon" },
  { name: "Sentinels", tag: "SEN", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "shield" },
  { name: "LOUD", tag: "LOUD", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "hexagon" },
  { name: "Fnatic", tag: "FNC", primaryColor: "#F97316", secondaryColor: "#18181B", crestStyle: "crest" },
  { name: "Paper Rex", tag: "PRX", primaryColor: "#F43F5E", secondaryColor: "#312E81", crestStyle: "wing" },
  { name: "DRX", tag: "DRX", primaryColor: "#3B82F6", secondaryColor: "#0F172A", crestStyle: "shield" },
  { name: "Team Heretics", tag: "TH", primaryColor: "#A855F7", secondaryColor: "#171717", crestStyle: "crest" },
  { name: "G2 Esports", tag: "G2", primaryColor: "#E11D48", secondaryColor: "#0F172A", crestStyle: "hexagon" },
  { name: "NRG Esports", tag: "NRG", primaryColor: "#06B6D4", secondaryColor: "#090D16", crestStyle: "shield" },
  { name: "Gen.G", tag: "GEN", primaryColor: "#EAB308", secondaryColor: "#111827", crestStyle: "crest" },
  { name: "EDward Gaming", tag: "EDG", primaryColor: "#DC2626", secondaryColor: "#0F172A", crestStyle: "wing" },
  { name: "Cloud9", tag: "C9", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "hexagon" },
  { name: "100 Thieves", tag: "100T", primaryColor: "#EF4444", secondaryColor: "#09090B", crestStyle: "shield" },
  { name: "NAVI", tag: "NAVI", primaryColor: "#FACC15", secondaryColor: "#1E293B", crestStyle: "wing" },
  { name: "Team Liquid", tag: "TL", primaryColor: "#2563EB", secondaryColor: "#0B1120", crestStyle: "crest" },
];

const DEMO_SPORT_PRESETS: Array<{
  name: string;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
}> = [
  { name: "Ingeniería FC", tag: "ING", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield" },
  { name: "Arquitectura SC", tag: "ARQ", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "crest" },
  { name: "Derecho United", tag: "DER", primaryColor: "#F59E0B", secondaryColor: "#451A03", crestStyle: "shield" },
  { name: "Administración Athletic", tag: "ADM", primaryColor: "#EF4444", secondaryColor: "#450A0A", crestStyle: "crest" },
  { name: "Medicina Atlético", tag: "MED", primaryColor: "#14B8A6", secondaryColor: "#134E4A", crestStyle: "hexagon" },
  { name: "Psicología Club", tag: "PSI", primaryColor: "#A855F7", secondaryColor: "#3B0764", crestStyle: "wing" },
  { name: "Contaduría Real", tag: "CON", primaryColor: "#3B82F6", secondaryColor: "#172554", crestStyle: "crest" },
  { name: "Sistemas Deportivo", tag: "SIS", primaryColor: "#06B6D4", secondaryColor: "#083344", crestStyle: "hexagon" },
  { name: "Economía Sporting", tag: "ECO", primaryColor: "#84CC16", secondaryColor: "#1A2E05", crestStyle: "shield" },
  { name: "Comunicación CF", tag: "COM", primaryColor: "#EC4899", secondaryColor: "#500724", crestStyle: "wing" },
  { name: "Diseño Titanes", tag: "DIS", primaryColor: "#F97316", secondaryColor: "#431407", crestStyle: "hexagon" },
  { name: "Industrial Halcones", tag: "IND", primaryColor: "#6366F1", secondaryColor: "#1E1B4B", crestStyle: "wing" },
  { name: "Ciencias Unión", tag: "CIE", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "crest" },
  { name: "Educación FC", tag: "EDU", primaryColor: "#EAB308", secondaryColor: "#422006", crestStyle: "shield" },
  { name: "Posgrados AC", tag: "POS", primaryColor: "#8B5CF6", secondaryColor: "#2E1065", crestStyle: "hexagon" },
  { name: "Egresados Star", tag: "EGR", primaryColor: "#F43F5E", secondaryColor: "#4C0519", crestStyle: "crest" },
];

export function TournamentWizard({ container, role }: TournamentWizardProps) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const validator = useMemo(() => new TournamentConfigValidator(), []);

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("Comité Deportivo MDGTYED");
  const [isPublished, setIsPublished] = useState(true);
  const [disciplineId, setDisciplineId] = useState<DisciplineId>("VALORANT");
  const [category, setCategory] = useState<DisciplineCategory>("ESPORTS");

  const [format, setFormat] = useState<TournamentFormat>("DOUBLE_ELIMINATION");
  const [seriesFormat, setSeriesFormat] = useState<SeriesFormat>("BO3");
  const [maxParticipants, setMaxParticipants] = useState<number>(8);
  const [groupsCount, setGroupsCount] = useState<number>(2);

  // Parámetros específicos por disciplina (Paso 2)
  const [mapPool, setMapPool] = useState<string[]>([
    "Abyss",
    "Bind",
    "Haven",
    "Lotus",
    "Sunset",
  ]);
  const [overtimeRule, setOvertimeRule] = useState("MR12 + Overtime Win-by-2");
  const [periodDurationMinutes, setPeriodDurationMinutes] = useState<number>(45);
  const [periodsCount, setPeriodsCount] = useState<number>(2);
  const [pointsPerSet, setPointsPerSet] = useState<number>(25);

  const [scoringStrategyKey, setScoringStrategyKey] =
    useState<ScoringStrategyKey>("ESPORTS_SERIES_3_0");
  const [tieBreakOrder, setTieBreakOrder] = useState<TieBreakStrategyKey[]>([
    "HEAD_TO_HEAD",
    "MAP_DIFFERENTIAL",
    "ROUND_DIFFERENTIAL",
  ]);

  const [configureLater, setConfigureLater] = useState(false);
  const [autoSeedMatches, setAutoSeedMatches] = useState(false);
  const [participants, setParticipants] = useState<DraftParticipantItem[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamTag, setNewTeamTag] = useState("");
  const [newTeamPrimary, setNewTeamPrimary] = useState("#10B981");
  const [newTeamSecondary, setNewTeamSecondary] = useState("#0F172A");
  const [newTeamCrest, setNewTeamCrest] = useState<CrestStyle>("shield");
  const [newTeamPlayers, setNewTeamPlayers] = useState("");
  const [openRegistrationAfterBuild, setOpenRegistrationAfterBuild] = useState(true);

  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const meta = DISCIPLINE_CATALOG[disciplineId];
  const accentHex = DISCIPLINE_ACCENT_HEX[disciplineId];

  const sportsList = useMemo(
    () => ALL_DISCIPLINES.filter((d) => d.category === "TRADITIONAL_SPORT"),
    []
  );
  const esportsList = useMemo(
    () => ALL_DISCIPLINES.filter((d) => d.category === "ESPORTS"),
    []
  );

  const moveStep = (next: number) => {
    setSubmitError("");
    setStep(next);
    setTimeout(() => headingRef.current?.focus(), 0);
  };

  const handleSelectDiscipline = (nextId: DisciplineId) => {
    const nextMeta = DISCIPLINE_CATALOG[nextId];
    setDisciplineId(nextId);
    setCategory(nextMeta.category);
    setFormat(nextMeta.recommendedTournamentFormat);
    setSeriesFormat(nextMeta.defaultSeriesFormat);
    setNewTeamPrimary(DISCIPLINE_ACCENT_HEX[nextId]);

    const poolDefaults = DISCIPLINE_MAP_POOLS[nextId];
    if (poolDefaults) {
      setMapPool(poolDefaults.slice(0, 5));
      setOvertimeRule(
        nextId === "CS2"
          ? "MR12 + Overtime MR3"
          : nextId === "VALORANT"
            ? "MR12 + Overtime Win-by-2"
            : "Reglas Oficiales de Torneo"
      );
    } else {
      setMapPool([]);
    }

    if (nextId === "FOOTBALL" || nextId === "EA_FC") {
      setPeriodsCount(2);
      setPeriodDurationMinutes(45);
    } else if (nextId === "BASKETBALL") {
      setPeriodsCount(4);
      setPeriodDurationMinutes(10);
    } else if (nextId === "VOLLEYBALL_SETS") {
      setPointsPerSet(25);
    }

    if (!nextMeta.allowedScoringKeys.includes(scoringStrategyKey)) {
      setScoringStrategyKey(nextMeta.defaultScoringKey);
    }

    const filteredTieBreak = tieBreakOrder.filter((key) => {
      if (nextMeta.category === "TRADITIONAL_SPORT" && key === "ROUND_DIFFERENTIAL") {
        return false;
      }
      return true;
    });
    setTieBreakOrder(
      filteredTieBreak.length > 0
        ? filteredTieBreak
        : [...nextMeta.defaultTieBreakOrder]
    );
  };

  const toggleMap = (mapName: string) => {
    setMapPool((prev) =>
      prev.includes(mapName) ? prev.filter((m) => m !== mapName) : [...prev, mapName]
    );
  };

  const toggleTieBreak = (key: TieBreakStrategyKey) => {
    setTieBreakOrder((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const moveTieBreak = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= tieBreakOrder.length) return;
    setTieBreakOrder((prev) => {
      const next = [...prev];
      const temp = next[index]!;
      next[index] = next[target]!;
      next[target] = temp;
      return next;
    });
  };

  const handleAddParticipant = () => {
    if (!newTeamName.trim()) return;
    if (participants.length >= maxParticipants) return;
    const cleanName = newTeamName.trim();
    if (participants.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
      setSubmitError(`El participante "${cleanName}" ya fue agregado.`);
      return;
    }
    setSubmitError("");
    const players = newTeamPlayers
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const id = `prt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const autoTag =
      newTeamTag.trim().toUpperCase().slice(0, 4) ||
      cleanName
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 4);

    setParticipants((prev) => [
      ...prev,
      {
        id,
        name: cleanName,
        shortName: autoTag,
        tag: autoTag,
        primaryColor: newTeamPrimary,
        secondaryColor: newTeamSecondary,
        crestStyle: newTeamCrest,
        players,
      },
    ]);
    setNewTeamName("");
    setNewTeamTag("");
    setNewTeamPlayers("");
  };

  const handleAutocompleteDemo = () => {
    setConfigureLater(false);
    setAutoSeedMatches(true);
    setOpenRegistrationAfterBuild(true);
    setSubmitError("");
    const pool = category === "ESPORTS" ? DEMO_ESPORT_PRESETS : DEMO_SPORT_PRESETS;
    const targetCount = Math.min(maxParticipants, 16);
    const existing = new Set(participants.map((p) => p.name.toLowerCase()));
    const nextList = [...participants];

    for (let i = 0; i < pool.length && nextList.length < targetCount; i++) {
      const preset = pool[i]!;
      if (existing.has(preset.name.toLowerCase())) continue;
      const id = `prt_seed_${i}_${Date.now().toString(36)}`;
      const players =
        category === "ESPORTS"
          ? [`${preset.tag}_Carry`, `${preset.tag}_IGL`, `${preset.tag}_Flex`]
          : [`Cap. ${preset.tag}`, `Del. ${preset.tag}`, `Med. ${preset.tag}`];
      nextList.push({
        id,
        name: preset.name,
        shortName: preset.tag,
        tag: preset.tag,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        crestStyle: preset.crestStyle,
        players,
      });
      existing.add(preset.name.toLowerCase());
    }
    setParticipants(nextList);
  };

  const builtPhases: TournamentPhaseConfig[] = useMemo(() => {
    const doubleRoundRobin = seriesFormat === "HOME_AND_AWAY";
    switch (format) {
      case "ROUND_ROBIN":
        return [{ id: "phase_rr", name: "Liga Regular", type: "LEAGUE", doubleRoundRobin }];
      case "SINGLE_ELIMINATION":
        return [{ id: "phase_se", name: "Eliminación Directa", type: "PLAYOFF" }];
      case "DOUBLE_ELIMINATION":
        return [
          {
            id: "phase_de",
            name: "Doble Eliminación (Upper / Lower)",
            type: "PLAYOFF",
          },
        ];
      case "SWISS_STAGE":
        return [
          {
            id: "phase_swiss",
            name: "Fase Suiza",
            type: "SWISS",
            swissRounds: Math.max(3, Math.ceil(Math.log2(maxParticipants))),
          },
        ];
      case "GROUPS_PLAYOFFS":
        return [
          {
            id: "phase_groups",
            name: "Fase de Grupos",
            type: "GROUP",
            groupCount: groupsCount,
            qualifiersPerGroup: 2,
            doubleRoundRobin,
          },
          { id: "phase_playoffs", name: "Llaves Finales", type: "PLAYOFF" },
        ];
    }
  }, [format, seriesFormat, maxParticipants, groupsCount]);

  const minParticipants =
    format === "ROUND_ROBIN" || format === "SWISS_STAGE"
      ? Math.min(3, maxParticipants)
      : Math.min(2, maxParticipants);

  const disciplineConfig: DisciplineRuntimeConfig = useMemo(() => {
    if (category === "ESPORTS") {
      return {
        mapPool: mapPool.length > 0 ? mapPool : undefined,
        overtimeRule,
      };
    }
    if (disciplineId === "VOLLEYBALL_SETS") {
      return { pointsPerSet };
    }
    return { periodsCount, periodDurationMinutes };
  }, [
    category,
    disciplineId,
    mapPool,
    overtimeRule,
    periodsCount,
    periodDurationMinutes,
    pointsPerSet,
  ]);

  const validation = useMemo(() => {
    const initialParticipants = configureLater
      ? []
      : participants.map(
          (p) =>
            new Participant({
              id: p.id,
              name: p.name,
              shortName: p.shortName,
              tag: p.tag,
              primaryColor: p.primaryColor,
              secondaryColor: p.secondaryColor,
              crestStyle: p.crestStyle,
              players: p.players.map(
                (pl, idx) =>
                  new Player({
                    id: `${p.id}_p${idx + 1}`,
                    name: pl,
                    participantId: p.id,
                    ign: category === "ESPORTS" ? pl : undefined,
                  })
              ),
            })
        );

    return validator.validate({
      name,
      organizer,
      category,
      disciplineId,
      modality: meta.legacyModality,
      format,
      seriesFormat,
      minParticipants,
      maxParticipants,
      groupsCount: format === "GROUPS_PLAYOFFS" ? groupsCount : undefined,
      phases: builtPhases,
      scoringStrategyKey,
      tieBreakOrder,
      statisticsStrategyKey: meta.defaultStatisticsKey,
      bestOfSets: getBestOfCount(seriesFormat),
      disciplineConfig,
      isPublished,
      initialParticipants,
    });
  }, [
    validator,
    name,
    organizer,
    category,
    disciplineId,
    meta,
    format,
    seriesFormat,
    minParticipants,
    maxParticipants,
    groupsCount,
    builtPhases,
    scoringStrategyKey,
    tieBreakOrder,
    disciplineConfig,
    isPublished,
    configureLater,
    participants,
  ]);

  const handleBuildTournament = () => {
    setSubmitError("");
    if (!validation.valid) {
      setSubmitError(validation.errors.join(" "));
      return;
    }

    setSubmitting(true);
    try {
      const actorName = organizer.trim() || "Organizador MDGTYED";
      const initialParticipants = configureLater
        ? []
        : participants.map(
            (p, idx) =>
              new Participant({
                id: p.id,
                name: p.name,
                shortName: p.shortName,
                tag: p.tag,
                primaryColor: p.primaryColor,
                secondaryColor: p.secondaryColor,
                crestStyle: p.crestStyle,
                seed: idx + 1,
                players: p.players.map(
                  (pl, pIdx) =>
                    new Player({
                      id: `${p.id}_p${pIdx + 1}`,
                      name: pl,
                      participantId: p.id,
                      number: pIdx + 1,
                      ign: category === "ESPORTS" ? pl : undefined,
                    })
                ),
              })
          );

      const created = container.tournamentService.createTournament(
        {
          name: name.trim(),
          organizer: actorName,
          isPublished,
          category,
          disciplineId,
          format,
          seriesFormat,
          maxParticipants,
          minParticipants,
          groupsCount: format === "GROUPS_PLAYOFFS" ? groupsCount : undefined,
          phases: builtPhases,
          scoringStrategyKey,
          tieBreakOrder,
          statisticsStrategyKey: meta.defaultStatisticsKey,
          disciplineConfig,
          initialParticipants,
          openRegistrationImmediately: openRegistrationAfterBuild || autoSeedMatches,
        },
        actorName,
        role
      );

      if (autoSeedMatches && initialParticipants.length >= minParticipants) {
        container.participantService.closeRegistration(created.id, actorName, role);
        container.participantService.generateFixture(created.id, actorName, role);
        container.participantService.startTournament(created.id, actorName, role);

        const loaded = container.tournamentRepo.findById(created.id)!;
        const playable = loaded.getMatches().filter((m) => !m.isBye && m.homeParticipantId && m.awayParticipantId);
        const toSimulate = playable.slice(0, Math.min(2, playable.length));
        toSimulate.forEach((m, idx) => {
          container.scoreService.startMatch(created.id, m.id, actorName, "REFEREE");
          const winHome = idx % 2 === 0;
          const bo = getBestOfCount(seriesFormat);
          const homeFinal = bo >= 3 ? (winHome ? 2 : 1) : winHome ? 3 : 1;
          const awayFinal = bo >= 3 ? (winHome ? 1 : 2) : winHome ? 1 : 2;
          container.scoreService.finishMatch(created.id, m.id, actorName, "REFEREE", {
            home: homeFinal,
            away: awayFinal,
          });
        });
      }

      router.push(`/torneos/${created.id}`);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Error al construir el torneo."
      );
      setSubmitting(false);
    }
  };

  if (role !== "ORGANIZER") {
    return (
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-amber-200">
        <h2 className="text-lg font-bold">Acceso restringido a Organizador</h2>
        <p className="mt-1 text-sm text-amber-100/80">
          Cambia el rol activo a <strong>Organizador / Admin</strong> en la barra superior
          para diseñar y construir nuevos torneos con el patrón Builder.
        </p>
      </div>
    );
  }

  const availablePool = DISCIPLINE_MAP_POOLS[disciplineId] ?? [];
  const previewTag =
    newTeamTag.trim().toUpperCase().slice(0, 4) ||
    (newTeamName.trim()
      ? newTeamName
          .trim()
          .split(/\s+/)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("")
          .slice(0, 4)
      : "TAG");

  return (
    <div className="space-y-6">
      {/* Progress bar */}
      <nav aria-label="Progreso del asistente" className="rounded-2xl border border-white/10 bg-[#0F1623] p-4">
        <ol className="grid gap-2 sm:grid-cols-5">
          {STEPS.map((s, idx) => {
            const active = idx === step;
            const done = idx < step;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => moveStep(idx)}
                  aria-current={active ? "step" : undefined}
                  style={active ? { borderColor: accentHex } : undefined}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold tabular-nums transition ${
                    active
                      ? "bg-white/10 text-white"
                      : done
                        ? "border-emerald-500/30 bg-emerald-950/30 text-emerald-200 hover:border-emerald-400/50"
                        : "border-white/10 bg-[#090D16] text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  <span>{s.label}</span>
                  {done && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Step Card */}
      <section className="rounded-2xl border border-white/10 bg-[#0F1623] p-6 sm:p-8">
        {step === 0 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-black text-white outline-none"
                >
                  Paso 1 — Disciplina Competitiva
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Elige un deporte tradicional o videojuego oficial. Las paletas, formatos,
                  map pools y estadísticas se adaptan automáticamente.
                </p>
              </div>
              <PatternBadge pattern="Builder" />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="trn-name" className="text-xs font-bold uppercase tracking-wide text-slate-300">
                  Nombre del torneo *
                </label>
                <input
                  id="trn-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Torneo Interfacultades Valorant 2026"
                  className="min-h-11 rounded-xl border border-white/15 bg-[#090D16] px-3.5 text-sm text-white placeholder:text-slate-500"
                />
                {validation.fieldErrors.name && (
                  <span className="text-xs font-medium text-rose-400">
                    {validation.fieldErrors.name}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="trn-org" className="text-xs font-bold uppercase tracking-wide text-slate-300">
                  Organizador *
                </label>
                <input
                  id="trn-org"
                  type="text"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="Ej. Liga Universitaria"
                  className="min-h-11 rounded-xl border border-white/15 bg-[#090D16] px-3.5 text-sm text-white placeholder:text-slate-500"
                />
                {validation.fieldErrors.organizer && (
                  <span className="text-xs font-medium text-rose-400">
                    {validation.fieldErrors.organizer}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090D16] px-4 py-3">
              <div>
                <p className="text-sm font-bold text-white">Visibilidad del Torneo</p>
                <p className="text-xs text-slate-400">
                  {isPublished
                    ? "Torneo Público: visible en el portal para espectadores."
                    : "Torneo Privado: restringido a Organizadores y Planilleros."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublished}
                onClick={() => setIsPublished((v) => !v)}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                  isPublished ? "bg-emerald-500" : "bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                    isPublished ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  <Trophy className="h-4 w-4" />
                  Deportes Tradicionales
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {sportsList.map((d) => {
                    const selected = disciplineId === d.id;
                    const dAccent = DISCIPLINE_ACCENT_HEX[d.id];
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectDiscipline(d.id)}
                        style={selected ? { borderColor: dAccent } : undefined}
                        className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                          selected
                            ? "bg-white/10"
                            : "border-white/10 bg-[#090D16] hover:border-white/25"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <DisciplineLogo disciplineId={d.id} size={36} />
                          {selected && <CheckCircle2 className="h-4 w-4" style={{ color: dAccent }} />}
                        </div>
                        <span className="mt-2.5 text-sm font-extrabold text-white">{d.name}</span>
                        <span className="mt-1 text-xs text-slate-400">{d.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                  <Gamepad2 className="h-4 w-4" />
                  Esports / Videojuegos Competitivos
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {esportsList.map((d) => {
                    const selected = disciplineId === d.id;
                    const dAccent = DISCIPLINE_ACCENT_HEX[d.id];
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectDiscipline(d.id)}
                        style={selected ? { borderColor: dAccent } : undefined}
                        className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                          selected
                            ? "bg-white/10"
                            : "border-white/10 bg-[#090D16] hover:border-white/25"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <DisciplineLogo disciplineId={d.id} size={36} />
                          {selected && <CheckCircle2 className="h-4 w-4" style={{ color: dAccent }} />}
                        </div>
                        <span className="mt-2.5 text-sm font-extrabold text-white">{d.name}</span>
                        <span className="mt-1 text-xs text-slate-400">{d.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-black text-white outline-none"
                >
                  Paso 2 — Formato, Series y Parámetros de {meta.name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Configuración recomendada:{" "}
                  <span className="font-semibold" style={{ color: accentHex }}>
                    {TOURNAMENT_FORMAT_LABELS[meta.recommendedTournamentFormat]} ·{" "}
                    {SERIES_FORMAT_LABELS[meta.defaultSeriesFormat]}
                  </span>
                </p>
              </div>
              <PatternBadge pattern="Builder" />
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                Estructura del Torneo
              </span>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {(Object.keys(TOURNAMENT_FORMAT_LABELS) as TournamentFormat[]).map((fmt) => {
                  const selected = format === fmt;
                  const isRecommended = fmt === meta.recommendedTournamentFormat;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      style={selected ? { borderColor: accentHex } : undefined}
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                        selected
                          ? "bg-white/10"
                          : "border-white/10 bg-[#090D16] hover:border-white/25"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-white">
                          {TOURNAMENT_FORMAT_LABELS[fmt]}
                        </span>
                        {isRecommended && (
                          <span className="rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            Ideal
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                  Capacidad de Participantes
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRESET_CAPACITIES.map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => setMaxParticipants(cap)}
                      className={`min-h-10 rounded-lg border px-4 text-sm font-bold tabular-nums transition ${
                        maxParticipants === cap
                          ? "border-white bg-white text-slate-950"
                          : "border-white/10 bg-[#090D16] text-slate-200 hover:border-white/25"
                      }`}
                    >
                      {cap} equipos
                    </button>
                  ))}
                </div>
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                  <span>Personalizado:</span>
                  <input
                    type="number"
                    min={2}
                    max={64}
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(Math.max(2, Number(e.target.value) || 2))}
                    className="w-24 rounded-lg border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-sm font-bold text-white tabular-nums"
                  />
                </label>
                {validation.fieldErrors.capacity && (
                  <p className="text-xs font-medium text-rose-400">
                    {validation.fieldErrors.capacity}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                  Formato de Encuentro / Serie
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(SERIES_FORMAT_LABELS) as SeriesFormat[]).map((sf) => {
                    const allowed = meta.allowedSeriesFormats.includes(sf);
                    const selected = seriesFormat === sf;
                    return (
                      <button
                        key={sf}
                        type="button"
                        onClick={() => setSeriesFormat(sf)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs font-bold transition ${
                          selected
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-200"
                            : allowed
                              ? "border-white/10 bg-[#090D16] text-slate-200 hover:border-white/25"
                              : "border-rose-500/20 bg-[#090D16]/40 text-slate-500"
                        }`}
                      >
                        <span>{SERIES_FORMAT_LABELS[sf]}</span>
                        {sf === meta.defaultSeriesFormat && (
                          <Star className="h-3.5 w-3.5 text-emerald-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {validation.fieldErrors.seriesFormat && (
                  <p className="text-xs font-medium text-rose-400">
                    {validation.fieldErrors.seriesFormat}
                  </p>
                )}
              </div>
            </div>

            {format === "GROUPS_PLAYOFFS" && (
              <div className="rounded-xl border border-white/10 bg-[#090D16] p-4">
                <label className="flex flex-wrap items-center gap-4 text-sm font-bold text-white">
                  <span>Cantidad de Grupos:</span>
                  {[2, 4].map((gc) => (
                    <button
                      key={gc}
                      type="button"
                      onClick={() => setGroupsCount(gc)}
                      className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold tabular-nums ${
                        groupsCount === gc
                          ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                          : "border-white/10 bg-[#0F1623] text-slate-300"
                      }`}
                    >
                      {gc} Grupos
                    </button>
                  ))}
                </label>
              </div>
            )}

            {/* Parámetros específicos por disciplina */}
            <div className="rounded-xl border border-white/10 bg-[#090D16] p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white">
                {category === "ESPORTS" ? (
                  <>
                    <MapIcon className="h-4 w-4" style={{ color: accentHex }} />
                    Parámetros Específicos de Esports ({meta.name})
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4" style={{ color: accentHex }} />
                    Reglamentación de Tiempos / Sets ({meta.name})
                  </>
                )}
              </div>

              {category === "ESPORTS" ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {availablePool.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-300">
                        Map Pool Oficial ({mapPool.length} seleccionados)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {availablePool.map((mapName) => {
                          const active = mapPool.includes(mapName);
                          return (
                            <button
                              key={mapName}
                              type="button"
                              onClick={() => toggleMap(mapName)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                                active
                                  ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                                  : "border-white/10 bg-[#0F1623] text-slate-400 hover:border-white/25"
                              }`}
                            >
                              {mapName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label
                      htmlFor="ot-rule"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      Rondas y Regla de Overtime
                    </label>
                    <select
                      id="ot-rule"
                      value={overtimeRule}
                      onChange={(e) => setOvertimeRule(e.target.value)}
                      className="min-h-10 w-full rounded-lg border border-white/15 bg-[#0F1623] px-3 text-xs font-semibold text-white"
                    >
                      <option value="MR12 + Overtime Win-by-2">MR12 + Overtime Win-by-2</option>
                      <option value="MR12 + Overtime MR3">MR12 + Overtime MR3 (CS2 Premier)</option>
                      <option value="MR12 + Muerte Súbita (Ronda 25)">MR12 + Muerte Súbita (Ronda 25)</option>
                      <option value="Reglas Oficiales de Torneo">Reglas Oficiales de Torneo</option>
                    </select>
                  </div>
                </div>
              ) : disciplineId === "VOLLEYBALL_SETS" ? (
                <div className="flex flex-wrap gap-3">
                  {[25, 21, 15].map((pts) => (
                    <button
                      key={pts}
                      type="button"
                      onClick={() => setPointsPerSet(pts)}
                      className={`rounded-lg border px-4 py-2 text-xs font-bold tabular-nums ${
                        pointsPerSet === pts
                          ? "border-sky-400 bg-sky-500/15 text-sky-200"
                          : "border-white/10 bg-[#0F1623] text-slate-300"
                      }`}
                    >
                      Sets a {pts} puntos (Tie-break 15 pts)
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-300">
                    Cantidad de {meta.periodLabel}s
                    <select
                      value={periodsCount}
                      onChange={(e) => setPeriodsCount(Number(e.target.value))}
                      className="min-h-10 rounded-lg border border-white/15 bg-[#0F1623] px-3 text-xs font-bold text-white tabular-nums"
                    >
                      <option value={2}>2 Tiempos (Reglamentario)</option>
                      <option value={4}>4 Cuartos (FIBA / NBA)</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-300">
                    Duración por {meta.periodLabel} (minutos)
                    <select
                      value={periodDurationMinutes}
                      onChange={(e) => setPeriodDurationMinutes(Number(e.target.value))}
                      className="min-h-10 rounded-lg border border-white/15 bg-[#0F1623] px-3 text-xs font-bold text-white tabular-nums"
                    >
                      <option value={45}>45 min (Fútbol 11)</option>
                      <option value={35}>35 min (Juvenil)</option>
                      <option value={25}>25 min (Fútbol 7 / Sala)</option>
                      <option value={12}>12 min (Cuarto NBA)</option>
                      <option value={10}>10 min (Cuarto FIBA)</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-black text-white outline-none"
                >
                  Paso 3 — Reglas de Puntuación y Desempate
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Selecciona la estrategia compatible con <strong>{meta.name}</strong> y
                  prioriza los criterios de desempate.
                </p>
              </div>
              <PatternBadge pattern="Strategy" />
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                Estrategia de Puntuación
              </span>
              <div className="grid gap-3 md:grid-cols-2">
                {meta.allowedScoringKeys.map((key) => {
                  const info = SCORING_DETAILS[key];
                  const selected = scoringStrategyKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setScoringStrategyKey(key)}
                      style={selected ? { borderColor: accentHex } : undefined}
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                        selected
                          ? "bg-white/10"
                          : "border-white/10 bg-[#090D16] hover:border-white/25"
                      }`}
                    >
                      <span className="text-sm font-extrabold text-white">{info.label}</span>
                      <span className="mt-1 text-xs text-slate-300">{info.breakdown}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                  Criterios Disponibles
                </span>
                <div className="space-y-2">
                  {ALL_TIEBREAK_KEYS.map((key) => {
                    const active = tieBreakOrder.includes(key);
                    const disabled =
                      meta.category === "TRADITIONAL_SPORT" && key === "ROUND_DIFFERENTIAL";
                    return (
                      <label
                        key={key}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                          disabled
                            ? "cursor-not-allowed border-white/5 bg-[#090D16]/40 text-slate-500"
                            : active
                              ? "cursor-pointer border-emerald-500/50 bg-emerald-500/10 text-white"
                              : "cursor-pointer border-white/10 bg-[#090D16] text-slate-300"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <input
                            type="checkbox"
                            disabled={disabled}
                            checked={active}
                            onChange={() => toggleTieBreak(key)}
                            className="h-4 w-4 accent-emerald-500"
                          />
                          {TIEBREAK_LABELS[key]}
                        </span>
                        {disabled && (
                          <span className="text-[10px] text-slate-500">Solo Esports</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                  Orden de Prioridad Activo
                </span>
                {tieBreakOrder.length === 0 ? (
                  <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-semibold text-rose-300">
                    Selecciona al menos un criterio de desempate.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {tieBreakOrder.map((key, idx) => (
                      <li
                        key={key}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090D16] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-black text-emerald-300 tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-white">
                            {TIEBREAK_LABELS[key]}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveTieBreak(idx, -1)}
                            aria-label={`Subir ${TIEBREAK_LABELS[key]}`}
                            className="rounded-md border border-white/10 p-1 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === tieBreakOrder.length - 1}
                            onClick={() => moveTieBreak(idx, 1)}
                            aria-label={`Bajar ${TIEBREAK_LABELS[key]}`}
                            className="rounded-md border border-white/10 p-1 text-slate-300 hover:bg-white/10 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-black text-white outline-none"
                >
                  Paso 4 — Equipos y Personalización de Escudos
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Personaliza el tag, paleta y escudo vectorial de cada equipo, o usa la carga
                  instantánea con partidos iniciales.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAutocompleteDemo}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 text-xs font-extrabold text-cyan-200 shadow-lg shadow-cyan-500/10 transition hover:bg-cyan-500/25"
              >
                <Sparkles className="h-4 w-4" />
                Autocompletar con equipos y partidos de prueba
              </button>
            </div>

            {autoSeedMatches && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
                <span>
                  Al construir el torneo se generará el fixture automáticamente y se simularán
                  resultados iniciales para demostración inmediata.
                </span>
                <button
                  type="button"
                  onClick={() => setAutoSeedMatches(false)}
                  className="font-bold underline"
                >
                  Solo inscribir equipos
                </button>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#090D16] p-3.5">
              <input
                type="checkbox"
                checked={configureLater}
                onChange={(e) => {
                  setConfigureLater(e.target.checked);
                  if (e.target.checked) setAutoSeedMatches(false);
                }}
                className="h-4 w-4 accent-emerald-500"
              />
              <div>
                <span className="block text-sm font-bold text-white">
                  Configurar inscripciones después de crear
                </span>
                <span className="text-xs text-slate-400">
                  El torneo se creará vacío listo para recibir equipos desde su centro de gestión.
                </span>
              </div>
            </label>

            {!configureLater && (
              <>
                <div className="space-y-4 rounded-xl border border-white/10 bg-[#090D16] p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <TeamCrest
                      tag={previewTag}
                      primaryColor={newTeamPrimary}
                      secondaryColor={newTeamSecondary}
                      crestStyle={newTeamCrest}
                      size={52}
                    />
                    <div className="grid flex-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          Nombre del equipo ({participants.length}/{maxParticipants})
                        </label>
                        <input
                          type="text"
                          value={newTeamName}
                          onChange={(e) => setNewTeamName(e.target.value)}
                          placeholder={category === "ESPORTS" ? "Ej. KRÜ Esports" : "Ej. Ingeniería FC"}
                          className="min-h-10 w-full rounded-lg border border-white/15 bg-[#0F1623] px-3 text-sm text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          TAG (2-4)
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={newTeamTag}
                          onChange={(e) => setNewTeamTag(e.target.value.toUpperCase())}
                          placeholder="KRU"
                          className="min-h-10 w-full rounded-lg border border-white/15 bg-[#0F1623] px-3 text-sm font-bold uppercase text-white"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-xs font-semibold text-slate-400">
                          Roster inicial (coma)
                        </label>
                        <input
                          type="text"
                          value={newTeamPlayers}
                          onChange={(e) => setNewTeamPlayers(e.target.value)}
                          placeholder={category === "ESPORTS" ? "keznit, Melser, Shyy" : "Carlos Ruiz, Mateo Díaz"}
                          className="min-h-10 w-full rounded-lg border border-white/15 bg-[#0F1623] px-3 text-sm text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        Color Primario
                        <input
                          type="color"
                          value={newTeamPrimary}
                          onChange={(e) => setNewTeamPrimary(e.target.value)}
                          className="h-8 w-10 cursor-pointer rounded border border-white/20 bg-transparent"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        Color Secundario
                        <input
                          type="color"
                          value={newTeamSecondary}
                          onChange={(e) => setNewTeamSecondary(e.target.value)}
                          className="h-8 w-10 cursor-pointer rounded border border-white/20 bg-transparent"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        Estilo de Escudo
                        <select
                          value={newTeamCrest}
                          onChange={(e) => setNewTeamCrest(e.target.value as CrestStyle)}
                          className="min-h-9 rounded-lg border border-white/15 bg-[#0F1623] px-2.5 text-xs text-white"
                        >
                          {(Object.keys(CREST_STYLE_LABELS) as CrestStyle[]).map((st) => (
                            <option key={st} value={st}>
                              {CREST_STYLE_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={participants.length >= maxParticipants || !newTeamName.trim()}
                      onClick={handleAddParticipant}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-xs font-extrabold text-slate-950 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                      Agregar Equipo
                    </button>
                  </div>
                </div>

                {participants.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {participants.map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090D16] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamCrest
                            tag={p.tag}
                            primaryColor={p.primaryColor}
                            secondaryColor={p.secondaryColor}
                            crestStyle={p.crestStyle}
                            size={34}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                                #{idx + 1}
                              </span>
                              <span className="truncate text-sm font-bold text-white">
                                {p.name}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-slate-400">
                              {p.players.length > 0 ? p.players.join(", ") : "Sin roster"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setParticipants((prev) => prev.filter((item) => item.id !== p.id))
                          }
                          aria-label={`Eliminar ${p.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-black text-white outline-none"
                >
                  Paso 5 — Revisión y Construcción
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Verifica la ficha técnica y el diagnóstico de{" "}
                  <code>TournamentConfigValidator</code> antes de instanciar.
                </p>
              </div>
              <PatternBadge pattern="Builder" />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#090D16] p-5 text-sm">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <DisciplineLogo disciplineId={disciplineId} size={36} />
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      Ficha Técnica del Torneo
                    </h3>
                    <p className="font-bold text-white">{name || "Sin nombre"}</p>
                  </div>
                </div>
                <dl className="space-y-2 tabular-nums">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Organizador:</dt>
                    <dd className="font-semibold text-slate-200">{organizer || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Disciplina:</dt>
                    <dd className="font-bold" style={{ color: accentHex }}>
                      {meta.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Formato:</dt>
                    <dd className="font-semibold text-white">
                      {TOURNAMENT_FORMAT_LABELS[format]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Series:</dt>
                    <dd className="font-semibold text-white">
                      {SERIES_FORMAT_LABELS[seriesFormat]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Capacidad:</dt>
                    <dd className="font-semibold text-white">
                      {minParticipants} – {maxParticipants} participantes
                    </dd>
                  </div>
                  {category === "ESPORTS" && mapPool.length > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Map Pool:</dt>
                      <dd className="text-right text-xs font-semibold text-slate-200">
                        {mapPool.join(", ")}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Puntuación:</dt>
                    <dd className="font-semibold text-emerald-300">
                      {SCORING_DETAILS[scoringStrategyKey].label}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Inscritos iniciales:</dt>
                    <dd className="inline-flex items-center gap-1 font-semibold text-white">
                      <Users className="h-3.5 w-3.5 text-emerald-400" />
                      {configureLater ? 0 : participants.length}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-4">
                <div
                  className={`rounded-xl border p-5 ${
                    validation.valid
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-rose-500/40 bg-rose-500/10"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {validation.valid ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        <span className="text-emerald-200">
                          Validación de Dominio Aprobada
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-5 w-5 text-rose-400" />
                        <span className="text-rose-200">
                          Configuración Incompleta o Incompatible
                        </span>
                      </>
                    )}
                  </div>

                  {validation.valid ? (
                    <p className="mt-2 text-xs text-emerald-100/80">
                      <code>TournamentConfigValidator</code> verificó coherencia entre
                      disciplina, formato, capacidad, series y estrategias. Listo para
                      ejecutar <code>TournamentBuilder.build()</code>.
                    </p>
                  ) : (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-rose-200">
                      {validation.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#090D16] p-4">
                  <input
                    type="checkbox"
                    checked={openRegistrationAfterBuild}
                    onChange={(e) => setOpenRegistrationAfterBuild(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <div>
                    <span className="block text-sm font-bold text-white">
                      Abrir inscripciones automáticamente tras construir
                    </span>
                    <span className="text-xs text-slate-400">
                      Inicia en Borrador (DraftState) y pasa a Inscripciones Abiertas.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-200"
          >
            {submitError}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => moveStep(step - 1)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#090D16] px-4 py-2 text-xs font-bold text-slate-200 hover:border-white/30 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Anterior
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => moveStep(step + 1)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-slate-200"
            >
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!validation.valid || submitting}
              onClick={handleBuildTournament}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-40"
            >
              <Trophy className="h-4 w-4" />
              {submitting ? "Construyendo..." : "Construir Torneo"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

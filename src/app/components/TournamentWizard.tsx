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
  Gamepad2,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { TournamentConfigValidator } from "@/domain/builder/TournamentConfigValidator";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  ALL_DISCIPLINES,
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  DisciplineId,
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
import { SCORING_DETAILS, TIEBREAK_LABELS } from "./types";

interface DraftParticipantItem {
  id: string;
  name: string;
  shortName: string;
  players: string[];
}

interface TournamentWizardProps {
  container: MdgtyedContainer;
  role: UserRole;
}

const STEPS = [
  { id: "discipline", label: "1. Disciplina" },
  { id: "format", label: "2. Formato y Series" },
  { id: "rules", label: "3. Reglas (Strategy)" },
  { id: "participants", label: "4. Participantes" },
  { id: "review", label: "5. Construcción (Builder)" },
] as const;

const PRESET_CAPACITIES = [4, 8, 16, 32] as const;

const ALL_TIEBREAK_KEYS: TieBreakStrategyKey[] = [
  "HEAD_TO_HEAD",
  "GOAL_DIFFERENCE",
  "GOALS_FOR",
  "MAP_DIFFERENTIAL",
  "ROUND_DIFFERENTIAL",
  "FAIR_PLAY",
];

const DEMO_ESPORT_NAMES = [
  "Leviatán",
  "KRÜ Esports",
  "Sentinels",
  "LOUD",
  "Fnatic",
  "Paper Rex",
  "DRX",
  "Team Heretics",
  "G2 Esports",
  "NRG Esports",
  "Gen.G",
  "EDward Gaming",
  "Cloud9",
  "100 Thieves",
  "NAVI",
  "Team Liquid",
];

const DEMO_SPORT_NAMES = [
  "Ingeniería FC",
  "Arquitectura SC",
  "Derecho United",
  "Administración Athletic",
  "Medicina Atlético",
  "Psicología Club",
  "Contaduría Real",
  "Sistemas Deportivo",
  "Economía Sporting",
  "Comunicación CF",
  "Diseño Titanes",
  "Industrial Halcones",
  "Ciencias Unión",
  "Educación FC",
  "Posgrados AC",
  "Egresados Star",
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

  const [scoringStrategyKey, setScoringStrategyKey] =
    useState<ScoringStrategyKey>("ESPORTS_SERIES_3_0");
  const [tieBreakOrder, setTieBreakOrder] = useState<TieBreakStrategyKey[]>([
    "HEAD_TO_HEAD",
    "MAP_DIFFERENTIAL",
    "ROUND_DIFFERENTIAL",
  ]);

  const [configureLater, setConfigureLater] = useState(false);
  const [participants, setParticipants] = useState<DraftParticipantItem[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamPlayers, setNewTeamPlayers] = useState("");
  const [openRegistrationAfterBuild, setOpenRegistrationAfterBuild] = useState(true);

  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const meta = DISCIPLINE_CATALOG[disciplineId];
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

    // Sugerir formato, serie, puntuación y desempates ideales manteniendo datos compatibles (RNF-02)
    setFormat(nextMeta.recommendedTournamentFormat);
    setSeriesFormat(nextMeta.defaultSeriesFormat);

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
    const shortName = cleanName
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("")
      .slice(0, 4);
    setParticipants((prev) => [
      ...prev,
      { id, name: cleanName, shortName, players },
    ]);
    setNewTeamName("");
    setNewTeamPlayers("");
  };

  const handleSeedWizardParticipants = () => {
    setConfigureLater(false);
    setSubmitError("");
    const pool = category === "ESPORTS" ? DEMO_ESPORT_NAMES : DEMO_SPORT_NAMES;
    const targetCount = Math.min(maxParticipants, 16);
    const existing = new Set(participants.map((p) => p.name.toLowerCase()));
    const nextList = [...participants];

    for (let i = 0; i < pool.length && nextList.length < targetCount; i++) {
      const candidate = pool[i]!;
      if (existing.has(candidate.toLowerCase())) continue;
      const id = `prt_seed_${i}_${Date.now().toString(36)}`;
      const shortName = candidate
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 4);
      const players =
        category === "ESPORTS"
          ? [`${shortName}_Carry`, `${shortName}_IGL`, `${shortName}_Flex`]
          : [`Cap. ${shortName}`, `Del. ${shortName}`];
      nextList.push({ id, name: candidate, shortName, players });
      existing.add(candidate.toLowerCase());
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

  const validation = useMemo(() => {
    const initialParticipants = configureLater
      ? []
      : participants.map(
          (p) =>
            new Participant({
              id: p.id,
              name: p.name,
              shortName: p.shortName,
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
      const initialParticipants = configureLater
        ? []
        : participants.map(
            (p, idx) =>
              new Participant({
                id: p.id,
                name: p.name,
                shortName: p.shortName,
                seed: idx + 1,
                players: p.players.map(
                  (pl, pIdx) =>
                    new Player({
                      id: `${p.id}_p${pIdx + 1}`,
                      name: pl,
                      participantId: p.id,
                      ign: category === "ESPORTS" ? pl : undefined,
                    })
                ),
              })
          );

      const created = container.tournamentService.createTournament(
        {
          name: name.trim(),
          organizer: organizer.trim(),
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
          initialParticipants,
          openRegistrationImmediately: openRegistrationAfterBuild,
        },
        organizer.trim() || "Organizador MDGTYED",
        role
      );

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

  return (
    <div className="space-y-6">
      {/* Progress bar */}
      <nav aria-label="Progreso del asistente" className="rounded-2xl border border-[#243047] bg-[#111827] p-4">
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
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : done
                        ? "border-emerald-500/30 bg-emerald-950/30 text-emerald-200 hover:border-emerald-400/50"
                        : "border-[#243047] bg-[#0b101b] text-slate-400 hover:border-slate-500 hover:text-slate-200"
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
      <section className="rounded-2xl border border-[#243047] bg-[#111827] p-6 sm:p-8">
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-xl font-black text-white outline-none"
              >
                Paso 1 — ¿De qué trata tu torneo? (Disciplina)
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Elige un deporte tradicional o un videojuego competitivo. Esto adapta
                automáticamente los formatos, eventos y estadísticas.
              </p>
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
                  className="min-h-11 rounded-xl border border-[#2c3b57] bg-[#0b101b] px-3.5 text-sm text-white placeholder:text-slate-500"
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
                  className="min-h-11 rounded-xl border border-[#2c3b57] bg-[#0b101b] px-3.5 text-sm text-white placeholder:text-slate-500"
                />
                {validation.fieldErrors.organizer && (
                  <span className="text-xs font-medium text-rose-400">
                    {validation.fieldErrors.organizer}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#243047] bg-[#0b101b] px-4 py-3">
              <div>
                <p className="text-sm font-bold text-white">Visibilidad del Torneo</p>
                <p className="text-xs text-slate-400">
                  {isPublished
                    ? "Torneo Público: visible en el portal para espectadores."
                    : "Torneo Privado: solo visible para Organizadores y Planilleros."}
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
                <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Trophy className="h-4 w-4" />
                  Deportes Tradicionales
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {sportsList.map((d) => {
                    const selected = disciplineId === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectDiscipline(d.id)}
                        className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40"
                            : "border-[#243047] bg-[#0b101b] hover:border-slate-500"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-300">
                            {d.shortTag}
                          </span>
                          {selected && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                        </div>
                        <span className="mt-2 text-sm font-extrabold text-white">{d.name}</span>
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
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectDiscipline(d.id)}
                        className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/40"
                            : "border-[#243047] bg-[#0b101b] hover:border-slate-500"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-[10px] font-black text-cyan-300">
                            {d.shortTag}
                          </span>
                          {selected && <CheckCircle2 className="h-4 w-4 text-cyan-300" />}
                        </div>
                        <span className="mt-2 text-sm font-extrabold text-white">{d.name}</span>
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
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-xl font-black text-white outline-none"
              >
                Paso 2 — Formato de Competición y Series
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Configuración recomendada para <strong>{meta.name}</strong>:{" "}
                <span className="text-emerald-300">
                  {TOURNAMENT_FORMAT_LABELS[meta.recommendedTournamentFormat]} ·{" "}
                  {SERIES_FORMAT_LABELS[meta.defaultSeriesFormat]}
                </span>
              </p>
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
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-emerald-500 bg-emerald-500/10"
                          : "border-[#243047] bg-[#0b101b] hover:border-slate-500"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-white">
                          {TOURNAMENT_FORMAT_LABELS[fmt]}
                        </span>
                        {isRecommended && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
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
                      className={`min-h-10 rounded-lg border px-4 text-sm font-bold transition ${
                        maxParticipants === cap
                          ? "border-emerald-500 bg-emerald-500 text-slate-950"
                          : "border-[#243047] bg-[#0b101b] text-slate-200 hover:border-slate-500"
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
                    className="w-24 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 py-1.5 text-sm font-bold text-white"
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
                              ? "border-[#243047] bg-[#0b101b] text-slate-200 hover:border-slate-500"
                              : "border-rose-500/20 bg-[#0b101b]/40 text-slate-500"
                        }`}
                      >
                        <span>{SERIES_FORMAT_LABELS[sf]}</span>
                        {sf === meta.defaultSeriesFormat && (
                          <span className="text-[10px] text-emerald-400">★</span>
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
              <div className="rounded-xl border border-[#243047] bg-[#0b101b] p-4">
                <label className="flex flex-wrap items-center gap-4 text-sm font-bold text-white">
                  <span>Cantidad de Grupos:</span>
                  {[2, 4].map((gc) => (
                    <button
                      key={gc}
                      type="button"
                      onClick={() => setGroupsCount(gc)}
                      className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold ${
                        groupsCount === gc
                          ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                          : "border-[#243047] bg-[#111827] text-slate-300"
                      }`}
                    >
                      {gc} Grupos
                    </button>
                  ))}
                </label>
                {validation.fieldErrors.groupsCount && (
                  <p className="mt-2 text-xs font-medium text-rose-400">
                    {validation.fieldErrors.groupsCount}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-xl font-black text-white outline-none"
              >
                Paso 3 — Reglas de Puntuación y Desempate (Patrón Strategy)
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Selecciona la estrategia de puntuación compatible con{" "}
                <strong>{meta.name}</strong> y ordena la cadena de desempate.
              </p>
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
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-emerald-500 bg-emerald-500/10"
                          : "border-[#243047] bg-[#0b101b] hover:border-slate-500"
                      }`}
                    >
                      <span className="text-sm font-extrabold text-white">{info.label}</span>
                      <span className="mt-1 text-xs text-slate-300">{info.breakdown}</span>
                    </button>
                  );
                })}
              </div>
              {validation.fieldErrors.scoringStrategy && (
                <p className="text-xs font-medium text-rose-400">
                  {validation.fieldErrors.scoringStrategy}
                </p>
              )}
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
                            ? "cursor-not-allowed border-[#1e293b] bg-[#0b101b]/40 text-slate-500"
                            : active
                              ? "cursor-pointer border-emerald-500/50 bg-emerald-500/10 text-white"
                              : "cursor-pointer border-[#243047] bg-[#0b101b] text-slate-300"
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
                        className="flex items-center justify-between rounded-xl border border-[#243047] bg-[#0b101b] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-black text-emerald-300">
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
                            className="rounded-md border border-[#243047] p-1 text-slate-300 hover:bg-[#1a2438] disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === tieBreakOrder.length - 1}
                            onClick={() => moveTieBreak(idx, 1)}
                            aria-label={`Bajar ${TIEBREAK_LABELS[key]}`}
                            className="rounded-md border border-[#243047] p-1 text-slate-300 hover:bg-[#1a2438] disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
                {validation.fieldErrors.tieBreakOrder && (
                  <p className="text-xs font-medium text-rose-400">
                    {validation.fieldErrors.tieBreakOrder}
                  </p>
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
                  Paso 4 — Participantes e Inscripción Rápida
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Agrega equipos/clanes y sus jugadores ahora, o deja las inscripciones
                  abiertas para completarlas desde el panel del torneo.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSeedWizardParticipants}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25"
              >
                <Sparkles className="h-4 w-4" />
                Generar participantes de prueba ({Math.min(maxParticipants, 16)})
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#243047] bg-[#0b101b] p-3.5">
              <input
                type="checkbox"
                checked={configureLater}
                onChange={(e) => setConfigureLater(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <div>
                <span className="block text-sm font-bold text-white">
                  Configurar inscripciones después de crear
                </span>
                <span className="text-xs text-slate-400">
                  El torneo se creará listo para recibir equipos desde su centro de gestión.
                </span>
              </div>
            </label>

            {!configureLater && (
              <>
                <div className="grid gap-3 rounded-xl border border-[#243047] bg-[#0b101b] p-4 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Equipo / Clan ({participants.length}/{maxParticipants})
                    </label>
                    <input
                      type="text"
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      placeholder={category === "ESPORTS" ? "Ej. KRÜ Esports" : "Ej. Ingeniería FC"}
                      className="min-h-10 w-full rounded-lg border border-[#2c3b57] bg-[#111827] px-3 text-sm text-white"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="mb-1 block text-xs font-semibold text-slate-400">
                      Jugadores / Roster (separados por coma)
                    </label>
                    <input
                      type="text"
                      value={newTeamPlayers}
                      onChange={(e) => setNewTeamPlayers(e.target.value)}
                      placeholder={
                        category === "ESPORTS"
                          ? "Ej. keznit, Melser, Shyy"
                          : "Ej. Carlos Ruiz, Mateo Díaz"
                      }
                      className="min-h-10 w-full rounded-lg border border-[#2c3b57] bg-[#111827] px-3 text-sm text-white"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2">
                    <button
                      type="button"
                      disabled={participants.length >= maxParticipants || !newTeamName.trim()}
                      onClick={handleAddParticipant}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-xs font-bold text-slate-950 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                      Agregar
                    </button>
                  </div>
                </div>

                {participants.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {participants.map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl border border-[#243047] bg-[#0b101b] px-3.5 py-2.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-emerald-400">
                              #{idx + 1}
                            </span>
                            <span className="text-sm font-bold text-white">{p.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {p.players.length > 0
                              ? p.players.join(", ")
                              : "Sin roster asignado"}
                          </p>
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
            <div>
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-xl font-black text-white outline-none"
              >
                Paso 5 — Revisión y Construcción (Patrón Builder)
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Verifica el resumen completo y el diagnóstico de{" "}
                <code>TournamentConfigValidator</code> antes de instanciar el torneo.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-[#243047] bg-[#0b101b] p-5 text-sm">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  Ficha Técnica del Torneo
                </h3>
                <dl className="space-y-2">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Nombre:</dt>
                    <dd className="font-bold text-white">{name || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Organizador:</dt>
                    <dd className="font-semibold text-slate-200">{organizer || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Disciplina:</dt>
                    <dd className="font-bold text-cyan-300">{meta.name}</dd>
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
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Puntuación:</dt>
                    <dd className="font-semibold text-emerald-300">
                      {SCORING_DETAILS[scoringStrategyKey].label}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Desempate:</dt>
                    <dd className="text-right text-xs font-semibold text-slate-200">
                      {tieBreakOrder.map((k) => TIEBREAK_LABELS[k]).join(" → ")}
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

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#243047] bg-[#0b101b] p-4">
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
                      Se crea en estado Borrador (DraftState) y transiciona a Inscripciones
                      Abiertas listo para generar fixture.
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

        {/* Wizard footer navigation */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#1e293b] pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => moveStep(step - 1)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#2c3b57] bg-[#0b101b] px-4 py-2 text-xs font-bold text-slate-200 hover:border-slate-500 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Anterior
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => moveStep(step + 1)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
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

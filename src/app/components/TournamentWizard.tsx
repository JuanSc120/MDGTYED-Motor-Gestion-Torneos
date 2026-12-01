"use client";

import React, { useId, useRef, useState } from "react";
import {
  MODALITY_ALLOWED_SCORING,
  ScoringStrategyKey,
  SportModality,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
  UserRole,
} from "@/domain/entities/types";
import { FORMAT_LABELS, MODALITY_LABELS, SCORING_LABELS } from "./types";

interface TournamentWizardProps {
  role: UserRole;
  onExecute: (payload: Record<string, unknown>) => Promise<boolean>;
}

const STEPS = [
  { id: "sport", label: "1. Deporte" },
  { id: "format", label: "2. Formato" },
  { id: "participants", label: "3. Capacidad" },
  { id: "rules", label: "4. Reglas y Confirmar" },
] as const;

const TIEBREAK_OPTIONS: Array<{ key: TieBreakStrategyKey; label: string }> = [
  { key: "GOAL_DIFFERENCE", label: "Diferencia de goles / tantos" },
  { key: "HEAD_TO_HEAD", label: "Enfrentamiento directo" },
  { key: "GOALS_FOR", label: "Goles / tantos a favor" },
  { key: "FAIR_PLAY", label: "Fair Play (tarjetas)" },
];

export function TournamentWizard({ role, onExecute }: TournamentWizardProps) {
  const headingId = useId();
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [modality, setModality] = useState<SportModality>("FOOTBALL");
  const [format, setFormat] = useState<TournamentFormat>("LEAGUE");
  const [minParticipants, setMinParticipants] = useState("4");
  const [maxParticipants, setMaxParticipants] = useState("8");
  const [groupCount, setGroupCount] = useState("2");
  const [qualifiersPerGroup, setQualifiersPerGroup] = useState("2");
  const [doubleRoundRobin, setDoubleRoundRobin] = useState(false);
  const [scoringStrategyKey, setScoringStrategyKey] =
    useState<ScoringStrategyKey>("FOOTBALL_3_1_0");
  const [tieBreakOrder, setTieBreakOrder] = useState<TieBreakStrategyKey[]>([
    "GOAL_DIFFERENCE",
    "HEAD_TO_HEAD",
    "GOALS_FOR",
  ]);
  const [isPublished, setIsPublished] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const moveStep = (nextStep: number) => {
    setStep(nextStep);
    setTimeout(() => stepHeadingRef.current?.focus(), 0);
  };

  const handleModalityChange = (nextModality: SportModality) => {
    setModality(nextModality);
    const compatible = MODALITY_ALLOWED_SCORING[nextModality];
    if (!compatible.includes(scoringStrategyKey)) {
      setScoringStrategyKey(compatible[0]!);
    }
  };

  const toggleTieBreak = (key: TieBreakStrategyKey) => {
    setTieBreakOrder((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const validateCurrentStep = (): boolean => {
    const errors: Record<string, string> = {};
    if (step === 0 && !name.trim()) {
      errors.name = "Ingresa el nombre del torneo (ej. Copa Ingeniería 2026).";
    }
    if (step === 2) {
      const minVal = Number(minParticipants);
      const maxVal = Number(maxParticipants);
      if (!Number.isInteger(minVal) || minVal < 2) {
        errors.minParticipants = "La capacidad mínima debe ser un entero >= 2.";
      }
      if (!Number.isInteger(maxVal) || maxVal < minVal) {
        errors.maxParticipants = "La capacidad máxima debe ser >= a la mínima.";
      }
      if (format === "GROUPS_PLAYOFFS") {
        const groups = Number(groupCount);
        if (!Number.isInteger(groups) || groups < 2) {
          errors.groupCount = "Se requieren al menos 2 grupos.";
        } else if (minVal < groups * 2) {
          errors.minParticipants = `Con ${groups} grupos necesitas mínimo ${groups * 2} participantes.`;
        }
      }
    }
    if (step === 3 && tieBreakOrder.length === 0) {
      errors.tieBreak = "Selecciona al menos un criterio de desempate.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const buildPhases = (): TournamentPhaseConfig[] => {
    if (format === "LEAGUE") {
      return [{ id: "phase_league", name: "Liga Regular", type: "LEAGUE", doubleRoundRobin }];
    }
    if (format === "KNOCKOUT") {
      return [{ id: "phase_ko", name: "Eliminación Directa", type: "PLAYOFF" }];
    }
    return [
      {
        id: "phase_groups",
        name: "Fase de Grupos",
        type: "GROUP",
        groupCount: Number(groupCount),
        qualifiersPerGroup: Number(qualifiersPerGroup),
        doubleRoundRobin,
      },
      { id: "phase_playoffs", name: "Playoffs", type: "PLAYOFF" },
    ];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;

    if (step < STEPS.length - 1) {
      moveStep(step + 1);
      return;
    }

    setSubmitting(true);
    const ok = await onExecute({
      action: "CREATE_TOURNAMENT",
      name: name.trim(),
      modality,
      format,
      minParticipants: Number(minParticipants),
      maxParticipants: Number(maxParticipants),
      phases: buildPhases(),
      scoringStrategyKey,
      tieBreakOrder,
      isPublished,
    });
    setSubmitting(false);

    if (ok) {
      setName("");
      setFieldErrors({});
      moveStep(0);
    }
  };

  if (role !== "ORGANIZER") {
    return (
      <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
        <h2 className="text-lg font-bold">Asistente restringido a Organizador</h2>
        <p className="mt-1 text-sm">
          Cambia el rol activo a <strong>Organizador / Administrador</strong> en la barra
          superior para configurar nuevos torneos mediante <code>TournamentBuilder</code>.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs"
    >
      <div className="mb-6">
        <h2 id={headingId} className="text-xl font-bold text-slate-900">
          Asistente Modular de Torneos (Patrón Builder)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Configura modalidad, formato, capacidad y reglas paso a paso. Puedes retroceder
          conservando los datos compatibles.
        </p>
      </div>

      <nav aria-label="Progreso del asistente" className="mb-6">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((s, idx) => {
            const isActive = idx === step;
            const isDone = idx < step;
            return (
              <li
                key={s.id}
                aria-current={isActive ? "step" : undefined}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isActive
                    ? "border-teal-700 bg-teal-50 text-teal-900"
                    : isDone
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {s.label}
              </li>
            );
          })}
        </ol>
      </nav>

      <form onSubmit={handleSubmit} noValidate aria-labelledby={headingId}>
        {step === 0 && (
          <div className="space-y-5">
            <h3
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-slate-900 outline-none"
            >
              Paso 1: Nombre y Modalidad Deportiva
            </h3>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="trn-name" className="text-sm font-medium text-slate-800">
                Nombre del torneo <span aria-hidden="true">*</span>
              </label>
              <input
                id="trn-name"
                name="name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: "" }));
                }}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby="trn-name-help trn-name-error"
                placeholder="Ej. Torneo Interfacultades 2026"
                className="min-h-12 rounded-lg border border-slate-400 px-3 py-2 text-base text-slate-900"
              />
              <span id="trn-name-help" className="text-xs text-slate-500">
                Identificador público de la competición.
              </span>
              {fieldErrors.name && (
                <span id="trn-name-error" role="alert" className="text-xs font-medium text-red-700">
                  {fieldErrors.name}
                </span>
              )}
            </div>

            <fieldset className="space-y-2 rounded-lg border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">
                Modalidad deportiva
              </legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(MODALITY_LABELS) as SportModality[]).map((mod) => (
                  <label
                    key={mod}
                    className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-medium ${
                      modality === mod
                        ? "border-teal-700 bg-teal-50 text-teal-950"
                        : "border-slate-300 bg-white text-slate-800"
                    }`}
                  >
                    <input
                      type="radio"
                      name="modality"
                      value={mod}
                      checked={modality === mod}
                      onChange={() => handleModalityChange(mod)}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <span>{MODALITY_LABELS[mod]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h3
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-slate-900 outline-none"
            >
              Paso 2: Formato y Fases
            </h3>

            <fieldset className="space-y-2 rounded-lg border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">
                Formato de competición
              </legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(FORMAT_LABELS) as TournamentFormat[]).map((fmt) => (
                  <label
                    key={fmt}
                    className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-medium ${
                      format === fmt
                        ? "border-teal-700 bg-teal-50 text-teal-950"
                        : "border-slate-300 bg-white text-slate-800"
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      value={fmt}
                      checked={format === fmt}
                      onChange={() => setFormat(fmt)}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <span>{FORMAT_LABELS[fmt]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {format !== "KNOCKOUT" && (
              <div className="flex items-center gap-3">
                <input
                  id="double-rr"
                  type="checkbox"
                  checked={doubleRoundRobin}
                  onChange={(e) => setDoubleRoundRobin(e.target.checked)}
                  className="h-5 w-5 accent-teal-700"
                />
                <label htmlFor="double-rr" className="text-sm font-medium text-slate-800">
                  Ida y vuelta (doble vuelta en fase regular)
                </label>
              </div>
            )}

            {format === "GROUPS_PLAYOFFS" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="group-count" className="text-sm font-medium text-slate-800">
                    Número de grupos
                  </label>
                  <input
                    id="group-count"
                    type="number"
                    min={2}
                    max={8}
                    value={groupCount}
                    onChange={(e) => setGroupCount(e.target.value)}
                    className="min-h-12 rounded-lg border border-slate-400 px-3 py-2 text-base"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="qualifiers" className="text-sm font-medium text-slate-800">
                    Clasificados por grupo
                  </label>
                  <input
                    id="qualifiers"
                    type="number"
                    min={1}
                    max={4}
                    value={qualifiersPerGroup}
                    onChange={(e) => setQualifiersPerGroup(e.target.value)}
                    className="min-h-12 rounded-lg border border-slate-400 px-3 py-2 text-base"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h3
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-slate-900 outline-none"
            >
              Paso 3: Capacidad de Participantes
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cap-min" className="text-sm font-medium text-slate-800">
                  Cupo mínimo <span aria-hidden="true">*</span>
                </label>
                <input
                  id="cap-min"
                  type="text"
                  inputMode="numeric"
                  required
                  value={minParticipants}
                  onChange={(e) => setMinParticipants(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.minParticipants)}
                  className="min-h-12 rounded-lg border border-slate-400 px-3 py-2 text-base"
                />
                {fieldErrors.minParticipants && (
                  <span role="alert" className="text-xs font-medium text-red-700">
                    {fieldErrors.minParticipants}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cap-max" className="text-sm font-medium text-slate-800">
                  Cupo máximo <span aria-hidden="true">*</span>
                </label>
                <input
                  id="cap-max"
                  type="text"
                  inputMode="numeric"
                  required
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.maxParticipants)}
                  className="min-h-12 rounded-lg border border-slate-400 px-3 py-2 text-base"
                />
                {fieldErrors.maxParticipants && (
                  <span role="alert" className="text-xs font-medium text-red-700">
                    {fieldErrors.maxParticipants}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h3
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-slate-900 outline-none"
            >
              Paso 4: Estrategias de Puntuación y Desempate
            </h3>

            <fieldset className="space-y-2 rounded-lg border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">
                Estrategia de puntuación compatible ({MODALITY_LABELS[modality]})
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {MODALITY_ALLOWED_SCORING[modality].map((key) => (
                  <label
                    key={key}
                    className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-medium ${
                      scoringStrategyKey === key
                        ? "border-teal-700 bg-teal-50 text-teal-950"
                        : "border-slate-300 bg-white text-slate-800"
                    }`}
                  >
                    <input
                      type="radio"
                      name="scoringStrategyKey"
                      value={key}
                      checked={scoringStrategyKey === key}
                      onChange={() => setScoringStrategyKey(key)}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <span>{SCORING_LABELS[key]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2 rounded-lg border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-800">
                Criterios de desempate (orden de prioridad)
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TIEBREAK_OPTIONS.map((opt) => (
                  <label
                    key={opt.key}
                    className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 p-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={tieBreakOrder.includes(opt.key)}
                      onChange={() => toggleTieBreak(opt.key)}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
              {fieldErrors.tieBreak && (
                <span role="alert" className="text-xs font-medium text-red-700">
                  {fieldErrors.tieBreak}
                </span>
              )}
            </fieldset>

            <div className="flex items-center gap-3">
              <input
                id="publish-public"
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-5 w-5 accent-teal-700"
              />
              <label htmlFor="publish-public" className="text-sm font-medium text-slate-800">
                Publicar torneo en portal de consulta pública
              </label>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => moveStep(step - 1)}
            className="min-h-12 rounded-lg border border-slate-400 px-5 py-2 text-sm font-semibold text-slate-800 disabled:opacity-40"
          >
            Anterior
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 rounded-lg bg-teal-700 px-6 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {step < STEPS.length - 1
              ? "Siguiente"
              : submitting
                ? "Construyendo..."
                : "Construir Torneo en Borrador"}
          </button>
        </div>
      </form>
    </section>
  );
}

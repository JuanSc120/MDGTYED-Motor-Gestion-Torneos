"use client";

import React, { useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Settings2 } from "lucide-react";
import {
  DISCIPLINE_CATALOG,
  ScoringStrategyKey,
  TieBreakStrategyKey,
  UserRole,
} from "@/domain/entities/types";
import type { StandingEntry } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import type { RuleChangePreview } from "@/application/services/RulesService";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { DISCIPLINE_ACCENT_HEX } from "@/components/branding/DisciplineLogo";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { TeamCrest } from "@/components/branding/TeamCrest";
import { SCORING_DETAILS, TIEBREAK_LABELS } from "./types";

interface StandingsTableProps {
  tournament: SerializedTournament;
  standings: StandingEntry[];
  role: UserRole;
  onPreviewRules: (
    scoringKey: ScoringStrategyKey,
    tieBreakOrder: TieBreakStrategyKey[]
  ) => RuleChangePreview | null;
  onApplyRules: (
    scoringKey: ScoringStrategyKey,
    tieBreakOrder: TieBreakStrategyKey[],
    reason: string
  ) => void;
}

const ALL_TIEBREAK_KEYS: TieBreakStrategyKey[] = [
  "HEAD_TO_HEAD",
  "GOAL_DIFFERENCE",
  "GOALS_FOR",
  "MAP_DIFFERENTIAL",
  "ROUND_DIFFERENTIAL",
  "FAIR_PLAY",
];

export function StandingsTable({
  tournament,
  standings,
  role,
  onPreviewRules,
  onApplyRules,
}: StandingsTableProps) {
  const meta = DISCIPLINE_CATALOG[tournament.disciplineId];
  const accent = DISCIPLINE_ACCENT_HEX[tournament.disciplineId];
  const isEsports = meta.category === "ESPORTS";
  const isSets = tournament.disciplineId === "VOLLEYBALL_SETS";
  const allowsDraw = meta.allowsDraw;

  const [showEditor, setShowEditor] = useState(false);
  const [draftScoring, setDraftScoring] = useState<ScoringStrategyKey>(
    tournament.rules.scoringStrategyKey
  );
  const [draftTieBreak, setDraftTieBreak] = useState<TieBreakStrategyKey[]>(
    [...tournament.rules.tieBreakOrder]
  );
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<RuleChangePreview | null>(null);

  const toggleTb = (key: TieBreakStrategyKey) => {
    setDraftTieBreak((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
    setPreview(null);
  };

  const moveTb = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draftTieBreak.length) return;
    setDraftTieBreak((prev) => {
      const next = [...prev];
      const temp = next[idx]!;
      next[idx] = next[target]!;
      next[target] = temp;
      return next;
    });
    setPreview(null);
  };

  return (
    <div className="space-y-6">
      <section className="print-surface rounded-2xl border border-white/10 bg-[#0F1623] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-white">
                Tabla de Posiciones ({meta.name})
              </h2>
              <PatternBadge pattern="Strategy" />
            </div>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              Reglas v{tournament.rules.version}:{" "}
              <strong style={{ color: accent }}>
                {SCORING_DETAILS[tournament.rules.scoringStrategyKey].label}
              </strong>
              {" · Desempate: "}
              {tournament.rules.tieBreakOrder
                .map((k) => TIEBREAK_LABELS[k])
                .join(" → ")}
            </p>
          </div>

          {role === "ORGANIZER" && tournament.state !== "FINALIZED" && (
            <button
              type="button"
              onClick={() => {
                setDraftScoring(tournament.rules.scoringStrategyKey);
                setDraftTieBreak([...tournament.rules.tieBreakOrder]);
                setPreview(null);
                setShowEditor((v) => !v);
              }}
              className="no-print inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Settings2 className="h-4 w-4" />
              {showEditor ? "Cerrar Editor Strategy" : "Cambiar Estrategia en Vivo"}
            </button>
          )}
        </div>

        {showEditor && role === "ORGANIZER" && (
          <div className="no-print mb-6 space-y-4 rounded-xl border border-cyan-500/30 bg-[#090D16] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                Cambio Dinámico de Estrategia (Vista Previa + Rollback)
              </h3>
              <PatternBadge pattern="Strategy" />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  Estrategia de Puntuación Compatible
                </label>
                <select
                  value={draftScoring}
                  onChange={(e) => {
                    setDraftScoring(e.target.value as ScoringStrategyKey);
                    setPreview(null);
                  }}
                  className="min-h-10 w-full rounded-lg border border-white/15 bg-[#0F1623] px-3 text-xs font-semibold text-white"
                >
                  {meta.allowedScoringKeys.map((k) => (
                    <option key={k} value={k}>
                      {SCORING_DETAILS[k].label}
                    </option>
                  ))}
                </select>

                <label className="block pt-2 text-xs font-bold text-slate-300">
                  Justificación del Cambio *
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ej. Ajuste reglamentario aprobado por comité"
                  className="min-h-10 w-full rounded-lg border border-white/15 bg-[#0F1623] px-3 text-xs text-white"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-300">
                  Cadena de Desempate
                </span>
                <div className="space-y-1.5">
                  {ALL_TIEBREAK_KEYS.filter(
                    (k) => !(meta.category === "TRADITIONAL_SPORT" && k === "ROUND_DIFFERENTIAL")
                  ).map((k) => {
                    const active = draftTieBreak.includes(k);
                    const idx = draftTieBreak.indexOf(k);
                    return (
                      <div
                        key={k}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0F1623] px-2.5 py-1.5 text-xs"
                      >
                        <label className="flex cursor-pointer items-center gap-2 text-slate-200">
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleTb(k)}
                            className="accent-emerald-500"
                          />
                          <span>{TIEBREAK_LABELS[k]}</span>
                        </label>
                        {active && (
                          <div className="flex items-center gap-1">
                            <span className="mr-1 text-[10px] font-bold text-emerald-400 tabular-nums">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveTb(idx, -1)}
                              className="rounded border border-white/10 p-0.5 text-slate-300 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftTieBreak.length - 1}
                              onClick={() => moveTb(idx, 1)}
                              className="rounded border border-white/10 p-0.5 text-slate-300 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreview(onPreviewRules(draftScoring, draftTieBreak))}
                className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200"
              >
                Vista Previa de Impacto
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyRules(
                    draftScoring,
                    draftTieBreak,
                    reason || "Actualización de reglas desde tablero"
                  );
                  setShowEditor(false);
                  setPreview(null);
                }}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                Aplicar y Recalcular Posiciones
              </button>
            </div>

            {preview && (
              <div className="rounded-lg border border-white/10 bg-[#0F1623] p-3 text-xs tabular-nums">
                {preview.altersStartedKnockout && (
                  <p className="mb-2 flex items-center gap-1.5 font-bold text-rose-300">
                    <AlertTriangle className="h-4 w-4" />
                    Alerta: este cambio altera los clasificados de una eliminatoria ya
                    iniciada y será rechazado.
                  </p>
                )}
                <p className="mb-2 font-bold text-slate-300">
                  Vista previa de orden propuesto:
                </p>
                <div className="flex flex-wrap gap-2">
                  {preview.proposedStandings.map((s) => (
                    <span
                      key={s.participantId}
                      className="rounded-md border border-white/10 bg-[#090D16] px-2.5 py-1 text-slate-200"
                    >
                      #{s.position} {s.participantName} ({s.points} pts)
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Tabla de posiciones">
          <table className="standings-table">
            <thead>
              <tr>
                <th scope="col">Pos</th>
                <th scope="col">Participante</th>
                <th scope="col">PJ</th>
                <th scope="col">PG</th>
                {allowsDraw && <th scope="col">PE</th>}
                <th scope="col">PP</th>
                <th scope="col">{isEsports || isSets ? "Mapas +" : "GF"}</th>
                <th scope="col">{isEsports || isSets ? "Mapas -" : "GC"}</th>
                <th scope="col">DIF</th>
                {meta.isTacticalShooter && <th scope="col">Rondas +/-</th>}
                <th scope="col">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => {
                const team = tournament.participants.find(
                  (p) => p.id === row.participantId
                );
                return (
                  <tr key={row.participantId}>
                    <td data-label="Pos" className="font-black text-white">
                      {row.position}
                      {row.isTied ? " =" : ""}
                    </td>
                    <th scope="row">
                      <div className="flex items-center gap-2.5">
                        {team && (
                          <TeamCrest
                            tag={team.tag ?? team.shortName}
                            primaryColor={team.primaryColor}
                            secondaryColor={team.secondaryColor}
                            crestStyle={team.crestStyle}
                            size={26}
                          />
                        )}
                        <span>{row.participantName}</span>
                      </div>
                    </th>
                    <td data-label="PJ">{row.played}</td>
                    <td data-label="PG">{row.won}</td>
                    {allowsDraw && <td data-label="PE">{row.drawn}</td>}
                    <td data-label="PP">{row.lost}</td>
                    <td data-label="A favor">
                      {isEsports || isSets ? row.mapsWon : row.goalsFor}
                    </td>
                    <td data-label="En contra">
                      {isEsports || isSets ? row.mapsLost : row.goalsAgainst}
                    </td>
                    <td data-label="DIF">
                      {isEsports || isSets ? row.mapDifferential : row.goalDifference}
                    </td>
                    {meta.isTacticalShooter && (
                      <td data-label="Rondas +/-">{row.roundDifferential}</td>
                    )}
                    <td data-label="PTS" className="font-black" style={{ color: accent }}>
                      {row.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

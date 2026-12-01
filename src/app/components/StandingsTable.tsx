"use client";

import React, { useId, useState } from "react";
import {
  MODALITY_ALLOWED_SCORING,
  ScoringStrategyKey,
  UserRole,
} from "@/domain/entities/types";
import type {
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";
import type { StandingEntry } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { SCORING_LABELS } from "./types";

interface StandingsTableProps {
  tournament: SerializedTournament | null;
  standings: StandingEntry[];
  teamStats: TeamStatistics[];
  playerStats: PlayerStatistics[];
  role: UserRole;
  accessRestricted?: boolean;
  onExecute: (payload: Record<string, unknown>) => Promise<boolean>;
}

export function StandingsTable({
  tournament,
  standings,
  teamStats,
  playerStats,
  role,
  accessRestricted,
  onExecute,
}: StandingsTableProps) {
  const captionId = useId();
  const [selectedScoring, setSelectedScoring] = useState<ScoringStrategyKey | "">("");
  const [ruleReason, setRuleReason] = useState("");

  if (accessRestricted) {
    return (
      <section className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-rose-950">
        <h2 className="text-lg font-bold">Torneo no publicado</h2>
        <p className="mt-1 text-sm">
          Este torneo está restringido para consulta pública de espectadores.
        </p>
      </section>
    );
  }

  if (!tournament) {
    return (
      <section className="rounded-xl border border-slate-300 bg-white p-6">
        <p className="text-sm text-slate-600">No hay torneos disponibles para consultar.</p>
      </section>
    );
  }

  const compatibleScoring = MODALITY_ALLOWED_SCORING[tournament.modality];
  const activeScoring = selectedScoring || tournament.rules.scoringStrategyKey;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Tabla de Posiciones — {tournament.name}
            </h2>
            <p className="text-sm text-slate-600">
              Reglas v{tournament.rules.version}:{" "}
              <strong>{SCORING_LABELS[tournament.rules.scoringStrategyKey]}</strong> · Desempate:{" "}
              {tournament.rules.tieBreakOrder.join(" → ")}
            </p>
          </div>

          {role === "ORGANIZER" && compatibleScoring.length > 1 && (
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col text-xs font-medium text-slate-700">
                Estrategia (Strategy)
                <select
                  value={activeScoring}
                  onChange={(e) => setSelectedScoring(e.target.value as ScoringStrategyKey)}
                  className="min-h-10 rounded-lg border border-slate-400 bg-white px-2 text-xs"
                >
                  {compatibleScoring.map((k) => (
                    <option key={k} value={k}>
                      {SCORING_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                placeholder="Motivo del cambio"
                value={ruleReason}
                onChange={(e) => setRuleReason(e.target.value)}
                className="min-h-10 rounded-lg border border-slate-400 px-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  onExecute({
                    action: "APPLY_RULES",
                    tournamentId: tournament.id,
                    scoringStrategyKey: activeScoring,
                    reason: ruleReason || "Cambio de estrategia desde portal",
                  })
                }
                className="min-h-10 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white"
              >
                Aplicar y Recalcular
              </button>
            </div>
          )}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-wrapper"
        >
          <table className="standings-table">
            <caption id={captionId} className="sr-only">
              Tabla de posiciones oficiales de {tournament.name}
            </caption>
            <thead>
              <tr>
                <th scope="col">Pos</th>
                <th scope="col">Participante</th>
                <th scope="col">PJ</th>
                <th scope="col">PG</th>
                <th scope="col">PE</th>
                <th scope="col">PP</th>
                <th scope="col">GF</th>
                <th scope="col">GC</th>
                <th scope="col">DIF</th>
                <th scope="col">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => (
                <tr key={row.participantId}>
                  <td data-label="Pos" className="font-bold">
                    {row.position}
                    {row.isTied ? " =" : ""}
                  </td>
                  <th scope="row">{row.participantName}</th>
                  <td data-label="PJ">{row.played}</td>
                  <td data-label="PG">{row.won}</td>
                  <td data-label="PE">{row.drawn}</td>
                  <td data-label="PP">{row.lost}</td>
                  <td data-label="GF">{row.goalsFor}</td>
                  <td data-label="GC">{row.goalsAgainst}</td>
                  <td data-label="DIF">{row.goalDifference}</td>
                  <td data-label="PTS" className="font-bold text-teal-800">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
          <h3 className="mb-3 text-lg font-bold text-slate-900">Estadísticas Colectivas</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-2 pr-3">Equipo</th>
                  <th className="py-2 pr-3">% Victorias</th>
                  <th className="py-2 pr-3">Valla Invicta</th>
                  <th className="py-2">Dif.</th>
                </tr>
              </thead>
              <tbody>
                {teamStats.map((t) => (
                  <tr key={t.participantId} className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-medium">{t.participantName}</td>
                    <td className="py-2 pr-3">
                      {t.winPercentage === null ? "N/D" : `${t.winPercentage}%`}
                    </td>
                    <td className="py-2 pr-3">
                      {t.cleanSheets === null ? "N/D" : t.cleanSheets}
                    </td>
                    <td className="py-2">{t.difference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
          <h3 className="mb-3 text-lg font-bold text-slate-900">Estadísticas Individuales</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-2 pr-3">Jugador</th>
                  <th className="py-2 pr-3">Equipo</th>
                  <th className="py-2 pr-3">Goles / Pts</th>
                  <th className="py-2">Tarjetas</th>
                </tr>
              </thead>
              <tbody>
                {playerStats.map((p) => (
                  <tr key={p.playerId} className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-medium">{p.playerName}</td>
                    <td className="py-2 pr-3 text-slate-600">{p.participantName}</td>
                    <td className="py-2 pr-3">
                      {p.goals ?? p.pointsScored ?? p.aces ?? "N/D"}
                    </td>
                    <td className="py-2">
                      {p.yellowCards === null && p.redCards === null
                        ? "N/D"
                        : `${p.yellowCards ?? 0}A / ${p.redCards ?? 0}R`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

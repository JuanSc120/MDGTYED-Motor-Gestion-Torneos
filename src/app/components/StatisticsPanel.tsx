"use client";

import React from "react";
import { Award, BarChart3 } from "lucide-react";
import { DISCIPLINE_CATALOG } from "@/domain/entities/types";
import type {
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";

interface StatisticsPanelProps {
  tournament: SerializedTournament;
  teamStats: TeamStatistics[];
  playerStats: PlayerStatistics[];
}

export function StatisticsPanel({
  tournament,
  teamStats,
  playerStats,
}: StatisticsPanelProps) {
  const meta = DISCIPLINE_CATALOG[tournament.disciplineId];
  const isEsports = meta.category === "ESPORTS";
  const isBasketball = tournament.disciplineId === "BASKETBALL";
  const isSets = tournament.disciplineId === "VOLLEYBALL_SETS";

  const sortedPlayers = [...playerStats].sort((a, b) => {
    if (isEsports) return (b.kda ?? -1) - (a.kda ?? -1);
    if (isBasketball) return (b.pointsScored ?? -1) - (a.pointsScored ?? -1);
    if (isSets) return (b.aces ?? -1) - (a.aces ?? -1);
    return (b.goals ?? -1) - (a.goals ?? -1);
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-[#243047] bg-[#111827] p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-emerald-400" />
          <h3 className="text-base font-black text-white">
            Rendimiento Colectivo ({meta.name})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#243047] text-slate-400 uppercase">
                <th className="py-2 pr-3">Equipo / Roster</th>
                <th className="py-2 pr-3">PJ</th>
                <th className="py-2 pr-3">% Vic.</th>
                {isEsports || isSets ? (
                  <th className="py-2 pr-3">Mapas (G-P)</th>
                ) : (
                  <th className="py-2 pr-3">Valla Invicta</th>
                )}
                {meta.isTacticalShooter && <th className="py-2 pr-3">Rondas (G-P)</th>}
                <th className="py-2">Dif.</th>
              </tr>
            </thead>
            <tbody>
              {teamStats.map((t) => (
                <tr key={t.participantId} className="border-b border-[#1e293b] text-slate-200">
                  <td className="py-2.5 pr-3 font-bold text-white">{t.participantName}</td>
                  <td className="py-2.5 pr-3">{t.played}</td>
                  <td className="py-2.5 pr-3">
                    {t.winPercentage === null ? "N/D" : `${t.winPercentage}%`}
                  </td>
                  {isEsports || isSets ? (
                    <td className="py-2.5 pr-3">
                      {t.mapsWon === null ? "N/D" : `${t.mapsWon} - ${t.mapsLost}`}
                    </td>
                  ) : (
                    <td className="py-2.5 pr-3">
                      {t.cleanSheets === null ? "N/D" : t.cleanSheets}
                    </td>
                  )}
                  {meta.isTacticalShooter && (
                    <td className="py-2.5 pr-3">
                      {t.roundsWon === null ? "N/D" : `${t.roundsWon} - ${t.roundsLost}`}
                    </td>
                  )}
                  <td className="py-2.5 font-semibold text-emerald-300">{t.difference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#243047] bg-[#111827] p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-4 w-4 text-cyan-300" />
          <h3 className="text-base font-black text-white">
            {isEsports
              ? "Ranking Individual Esports (K / D / A & KDA)"
              : isBasketball
                ? "Líderes Individuales Baloncesto"
                : isSets
                  ? "Estadísticas por Jugador (Sets / Aces)"
                  : "Goleadores y Disciplina"}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#243047] text-slate-400 uppercase">
                <th className="py-2 pr-3">Jugador</th>
                <th className="py-2 pr-3">Equipo</th>
                {isEsports ? (
                  <>
                    <th className="py-2 pr-3">K</th>
                    <th className="py-2 pr-3">D</th>
                    <th className="py-2 pr-3">A</th>
                    <th className="py-2">KDA</th>
                  </>
                ) : isBasketball ? (
                  <>
                    <th className="py-2 pr-3">PTS</th>
                    <th className="py-2 pr-3">REB</th>
                    <th className="py-2 pr-3">AST</th>
                    <th className="py-2">Faltas</th>
                  </>
                ) : isSets ? (
                  <>
                    <th className="py-2 pr-3">Aces</th>
                    <th className="py-2 pr-3">Bloqueos</th>
                    <th className="py-2">Faltas</th>
                  </>
                ) : (
                  <>
                    <th className="py-2 pr-3">Goles</th>
                    <th className="py-2 pr-3">Asist.</th>
                    <th className="py-2">Tarjetas</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {sortedPlayers.map((p) => (
                <tr key={p.playerId} className="border-b border-[#1e293b] text-slate-200">
                  <td className="py-2.5 pr-3 font-bold text-white">{p.playerName}</td>
                  <td className="py-2.5 pr-3 text-slate-400">{p.participantName}</td>
                  {isEsports ? (
                    <>
                      <td className="py-2.5 pr-3">{p.kills ?? "N/D"}</td>
                      <td className="py-2.5 pr-3">{p.deaths ?? "N/D"}</td>
                      <td className="py-2.5 pr-3">{p.assists ?? "N/D"}</td>
                      <td className="py-2.5 font-black text-cyan-300">
                        {p.kda === null ? "N/D" : p.kda.toFixed(2)}
                      </td>
                    </>
                  ) : isBasketball ? (
                    <>
                      <td className="py-2.5 pr-3 font-bold text-emerald-300">
                        {p.pointsScored ?? "N/D"}
                      </td>
                      <td className="py-2.5 pr-3">{p.rebounds ?? "N/D"}</td>
                      <td className="py-2.5 pr-3">{p.assists ?? "N/D"}</td>
                      <td className="py-2.5">{p.fouls ?? "N/D"}</td>
                    </>
                  ) : isSets ? (
                    <>
                      <td className="py-2.5 pr-3 font-bold text-emerald-300">
                        {p.aces ?? "N/D"}
                      </td>
                      <td className="py-2.5 pr-3">{p.blocks ?? "N/D"}</td>
                      <td className="py-2.5">{p.fouls ?? "N/D"}</td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 pr-3 font-bold text-emerald-300">
                        {p.goals ?? "N/D"}
                      </td>
                      <td className="py-2.5 pr-3">{p.assists ?? "N/D"}</td>
                      <td className="py-2.5">
                        {p.yellowCards === null && p.redCards === null
                          ? "N/D"
                          : `${p.yellowCards ?? 0}A / ${p.redCards ?? 0}R`}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

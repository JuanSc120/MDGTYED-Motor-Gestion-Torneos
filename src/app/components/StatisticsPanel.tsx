"use client";

import React from "react";
import { Award, BarChart3 } from "lucide-react";
import { DISCIPLINE_CATALOG } from "@/domain/entities/types";
import type {
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { DISCIPLINE_ACCENT_HEX } from "@/components/BrandLogos";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { TeamCrest } from "@/components/TeamCrest";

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
  const accent = DISCIPLINE_ACCENT_HEX[tournament.disciplineId];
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
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" style={{ color: accent }} />
            <h3 className="font-display text-base font-black text-[var(--text-primary)]">
              Rendimiento Colectivo ({meta.name})
            </h3>
          </div>
          <PatternBadge pattern="Strategy" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] font-mono text-[11px] uppercase text-[var(--text-secondary)]">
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
              {teamStats.map((t) => {
                const team = tournament.participants.find(
                  (p) => p.id === t.participantId
                );
                return (
                  <tr key={t.participantId} className="border-b border-[var(--border-subtle)]/70 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">
                    <td className="py-2.5 pr-3 font-bold text-[var(--text-primary)]">
                      <div className="flex items-center gap-2">
                        {team && (
                          <TeamCrest
                            tag={team.tag ?? team.shortName}
                            primaryColor={team.primaryColor}
                            secondaryColor={team.secondaryColor}
                            crestStyle={team.crestStyle}
                            crestIcon={team.crestIcon}
                            customLogoUrl={team.customLogoUrl}
                            size={24}
                          />
                        )}
                        <span>{t.participantName}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{t.played}</td>
                    <td className="py-2.5 pr-3 font-mono">
                      {t.winPercentage === null ? "N/D" : `${t.winPercentage}%`}
                    </td>
                    {isEsports || isSets ? (
                      <td className="py-2.5 pr-3 font-mono">
                        {t.mapsWon === null ? "N/D" : `${t.mapsWon} - ${t.mapsLost}`}
                      </td>
                    ) : (
                      <td className="py-2.5 pr-3 font-mono">
                        {t.cleanSheets === null ? "N/D" : t.cleanSheets}
                      </td>
                    )}
                    {meta.isTacticalShooter && (
                      <td className="py-2.5 pr-3 font-mono">
                        {t.roundsWon === null ? "N/D" : `${t.roundsWon} - ${t.roundsLost}`}
                      </td>
                    )}
                    <td className="py-2.5 font-mono font-semibold" style={{ color: accent }}>
                      {t.difference}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--accent-esports)]" />
            <h3 className="font-display text-base font-black text-[var(--text-primary)]">
              {isEsports
                ? "Ranking Individual Esports (K / D / A & KDA)"
                : isBasketball
                  ? "Líderes Individuales Baloncesto"
                  : isSets
                    ? "Estadísticas por Jugador (Sets / Aces)"
                    : "Goleadores y Disciplina"}
            </h3>
          </div>
          <PatternBadge pattern="Strategy" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] font-mono text-[11px] uppercase text-[var(--text-secondary)]">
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
                <tr key={p.playerId} className="border-b border-[var(--border-subtle)]/70 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">
                  <td className="py-2.5 pr-3 font-bold text-[var(--text-primary)]">{p.playerName}</td>
                  <td className="py-2.5 pr-3 text-[var(--text-secondary)]">{p.participantName}</td>
                  {isEsports ? (
                    <>
                      <td className="py-2.5 pr-3 font-mono">{p.kills ?? "N/D"}</td>
                      <td className="py-2.5 pr-3 font-mono">{p.deaths ?? "N/D"}</td>
                      <td className="py-2.5 pr-3 font-mono">{p.assists ?? "N/D"}</td>
                      <td className="py-2.5 font-mono font-black text-[var(--accent-esports)]">
                        {p.kda === null ? "N/D" : p.kda.toFixed(2)}
                      </td>
                    </>
                  ) : isBasketball ? (
                    <>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[var(--accent-live)]">
                        {p.pointsScored ?? "N/D"}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{p.rebounds ?? "N/D"}</td>
                      <td className="py-2.5 pr-3 font-mono">{p.assists ?? "N/D"}</td>
                      <td className="py-2.5 font-mono">{p.fouls ?? "N/D"}</td>
                    </>
                  ) : isSets ? (
                    <>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[var(--accent-live)]">
                        {p.aces ?? "N/D"}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{p.blocks ?? "N/D"}</td>
                      <td className="py-2.5 font-mono">{p.fouls ?? "N/D"}</td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[var(--accent-live)]">
                        {p.goals ?? "N/D"}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{p.assists ?? "N/D"}</td>
                      <td className="py-2.5 font-mono">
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

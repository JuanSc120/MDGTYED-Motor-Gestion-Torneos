"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Download,
  Gamepad2,
  Plus,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import type { SafeUser } from "@/domain/auth";
import type { Tournament } from "@/domain/entities/Tournament";
import type { AuditLogEntry } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { STATUS_BADGES } from "@/app/components/types";

interface AdminOverviewModuleProps {
  tournaments: Tournament[];
  users: SafeUser[];
  auditLogs: readonly AuditLogEntry[];
  onExportSnapshot: () => void;
  onSelectModule: (module: "tournaments" | "users" | "audit") => void;
}

export function AdminOverviewModule({
  tournaments,
  users,
  auditLogs,
  onExportSnapshot,
  onSelectModule,
}: AdminOverviewModuleProps) {
  const totalTournaments = tournaments.length;
  const inProgress = tournaments.filter((t) => t.getStatus() === "IN_PROGRESS").length;
  const openRegistration = tournaments.filter(
    (t) => t.getStatus() === "REGISTRATION_OPEN"
  ).length;
  const sportsCount = tournaments.filter(
    (t) => t.category === "TRADITIONAL_SPORT"
  ).length;
  const esportsCount = tournaments.filter((t) => t.category === "ESPORTS").length;

  let liveMatches = 0;
  let finishedMatches = 0;
  let totalTeams = 0;
  let totalPlayers = 0;

  for (const t of tournaments) {
    const participants = t.getParticipants();
    totalTeams += participants.length;
    for (const p of participants) {
      totalPlayers += p.getPlayers().length;
    }
    for (const m of t.getMatches()) {
      if (m.isBye) continue;
      if (m.getStatus() === "LIVE" || m.getStatus() === "HALFTIME") liveMatches += 1;
      if (m.getStatus() === "FINISHED") finishedMatches += 1;
    }
  }

  const activeUsers = users.filter((u) => u.status === "ACTIVE");
  const activeUsersWith2FA = activeUsers.filter((u) => u.twoFactorEnabled).length;
  const twoFactorRate =
    activeUsers.length > 0
      ? Math.round((activeUsersWith2FA / activeUsers.length) * 100)
      : 0;

  const sportsPct =
    totalTournaments > 0 ? Math.round((sportsCount / totalTournaments) * 100) : 50;
  const esportsPct = totalTournaments > 0 ? 100 - sportsPct : 50;

  const recentAudits = [...auditLogs].reverse().slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Command Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF6B2C]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-esports)]">
              COMMAND CENTER · RESUMEN EJECUTIVO
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Control Operativo y Telemetría Competitiva
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Métricas en tiempo real calculadas desde los repositorios del motor MDGTYED.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/torneos/crear"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white shadow-[0_4px_16px_-4px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Crear Torneo
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
          >
            Ir al Hub
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={onExportSnapshot}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--accent-esports)]/45 bg-[var(--accent-esports)]/12 px-3.5 py-2 text-xs font-bold text-[var(--accent-esports)] transition hover:bg-[var(--accent-esports)]/20"
          >
            <Download className="h-3.5 w-3.5" />
            Respaldar Sistema
          </button>
        </div>
      </section>

      {/* 5 Live Competitive KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              Torneos Totales
            </span>
            <Trophy className="h-4 w-4 text-[#FF6B2C]" />
          </div>
          <div className="my-2.5">
            <p className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {totalTournaments}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {sportsCount} Deportes · {esportsCount} Esports
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div className="h-full rounded-full bg-[#FF6B2C]" style={{ width: "100%" }} />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              Torneos En Curso
            </span>
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-live)] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent-live)]" />
            </span>
          </div>
          <div className="my-2.5">
            <p className="font-mono text-3xl font-bold text-[var(--accent-live)] tabular-nums">
              {inProgress}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {openRegistration} en inscripción abierta
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div
              className="h-full rounded-full bg-[var(--accent-live)]"
              style={{
                width: `${totalTournaments > 0 ? Math.round((inProgress / totalTournaments) * 100) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              Partidos Vivo / Fin
            </span>
            <Swords className="h-4 w-4 text-[var(--accent-esports)]" />
          </div>
          <div className="my-2.5">
            <p className="font-mono text-3xl font-bold text-[var(--accent-esports)] tabular-nums">
              {liveMatches}{" "}
              <span className="text-base font-semibold text-[var(--text-secondary)]">
                / {finishedMatches}
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {liveMatches} en vivo · {finishedMatches} oficializados
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div
              className="h-full rounded-full bg-[var(--accent-esports)]"
              style={{
                width: `${
                  liveMatches + finishedMatches > 0
                    ? Math.round((finishedMatches / (liveMatches + finishedMatches)) * 100)
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              Equipos y Jugadores
            </span>
            <Users className="h-4 w-4 text-amber-500" />
          </div>
          <div className="my-2.5">
            <p className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
              {totalTeams}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {totalPlayers} jugadores inscritos en plantillas
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div className="h-full rounded-full bg-amber-500" style={{ width: "86%" }} />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
              Usuarios Activos 2FA
            </span>
            <ShieldCheck className="h-4 w-4 text-[var(--accent-live)]" />
          </div>
          <div className="my-2.5">
            <p className="font-mono text-3xl font-bold text-[var(--accent-live)] tabular-nums">
              {activeUsersWith2FA}
              <span className="text-base font-semibold text-[var(--text-secondary)]">
                /{activeUsers.length}
              </span>
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {twoFactorRate}% adopción 2FA en cuentas activas
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div
              className="h-full rounded-full bg-[var(--accent-live)]"
              style={{ width: `${twoFactorRate}%` }}
            />
          </div>
        </div>
      </section>

      {/* Distribution Bar: Traditional Sports vs Esports */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-[var(--accent-esports)]" />
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Distribución: Deportes Tradicionales vs. Esports
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[var(--accent-esports)]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-esports)]" />
              Tradicionales: {sportsPct}% ({sportsCount})
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#FF6B2C]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#FF6B2C]" />
              Esports: {esportsPct}% ({esportsCount})
            </span>
          </div>
        </div>

        <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-muted)] p-0.5">
          <div
            className="h-full rounded-l-full bg-[var(--accent-esports)] transition-all duration-500"
            style={{ width: `${sportsPct}%` }}
          />
          <div
            className="h-full rounded-r-full bg-[#FF6B2C] transition-all duration-500"
            style={{ width: `${esportsPct}%` }}
          />
        </div>
      </section>

      {/* Two-Column Quick Overview: Tournaments + Recent Security Logs */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Torneos Recientes
            </h2>
            <button
              type="button"
              onClick={() => onSelectModule("tournaments")}
              className="font-mono text-xs font-bold text-[#FF6B2C] hover:underline"
            >
              Gestionar todos →
            </button>
          </div>
          <div className="space-y-2">
            {tournaments.slice(0, 4).map((t) => {
              const badge = STATUS_BADGES[t.getStatus()];
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                      {t.name}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {t.disciplineId} · {t.getParticipants().length}/{t.capacity.max} cupos
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--accent-live)]" />
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Eventos Recientes de Auditoría
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectModule("audit")}
              className="font-mono text-xs font-bold text-[var(--accent-esports)] hover:underline"
            >
              Ver visor completo →
            </button>
          </div>
          <div className="space-y-2">
            {recentAudits.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Sin eventos registrados todavía.
              </p>
            ) : (
              recentAudits.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 font-mono text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--accent-live)]">
                      [{entry.entityType}] {entry.action}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[var(--text-secondary)]">
                    {entry.actor} — {entry.reason}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

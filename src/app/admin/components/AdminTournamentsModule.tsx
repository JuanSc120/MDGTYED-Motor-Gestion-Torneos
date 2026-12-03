"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  Unlock,
} from "lucide-react";
import { Tournament } from "@/domain/entities/Tournament";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  SERIES_FORMAT_LABELS,
  TOURNAMENT_FORMAT_LABELS,
  TournamentStatusName,
} from "@/domain/entities/types";
import { DisciplineLogo } from "@/components/BrandLogos";
import { STATUS_BADGES } from "@/app/components/types";

interface AdminTournamentsModuleProps {
  tournaments: Tournament[];
  onTogglePublish: (tournament: Tournament) => void;
  onOpenRegistration: (tournament: Tournament) => void;
  onPause: (tournament: Tournament) => void;
  onResume: (tournament: Tournament) => void;
  onFinalize: (tournament: Tournament) => void;
  onDelete: (tournament: Tournament) => void;
}

export function AdminTournamentsModule({
  tournaments,
  onTogglePublish,
  onOpenRegistration,
  onPause,
  onResume,
  onFinalize,
  onDelete,
}: AdminTournamentsModuleProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | DisciplineCategory>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TournamentStatusName>("ALL");
  const [visibilityFilter, setVisibilityFilter] = useState<"ALL" | "PUBLIC" | "PRIVATE">(
    "ALL"
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournaments.filter((t) => {
      if (categoryFilter !== "ALL" && t.category !== categoryFilter) return false;
      if (statusFilter !== "ALL" && t.getStatus() !== statusFilter) return false;
      if (visibilityFilter === "PUBLIC" && !t.getIsPublished()) return false;
      if (visibilityFilter === "PRIVATE" && t.getIsPublished()) return false;
      if (!q) return true;
      const meta = DISCIPLINE_CATALOG[t.disciplineId];
      return (
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.organizer.toLowerCase().includes(q) ||
        meta.name.toLowerCase().includes(q)
      );
    });
  }, [tournaments, search, categoryFilter, statusFilter, visibilityFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF6B2C]">
            CICLO DE VIDA Y VISIBILIDAD
          </span>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Gestión Integral de Torneos ({filtered.length}/{tournaments.length})
          </h1>
        </div>
        <Link
          href="/torneos/crear"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white shadow-[0_4px_14px_-4px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Nuevo Torneo
        </Link>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por nombre, ID, organizador o disciplina..."
            className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-esports)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "ALL" | DisciplineCategory)
            }
            className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="ALL">Todas las disciplinas</option>
            <option value="TRADITIONAL_SPORT">Deportes Tradicionales</option>
            <option value="ESPORTS">Esports</option>
          </select>

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | TournamentStatusName)
            }
            className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="ALL">Todos los estados</option>
            <option value="DRAFT">Borrador (DRAFT)</option>
            <option value="REGISTRATION_OPEN">Inscripciones Abiertas</option>
            <option value="IN_PROGRESS">En Curso</option>
            <option value="PAUSED">Pausado</option>
            <option value="FINALIZED">Finalizado</option>
          </select>

          <select
            aria-label="Filtrar por visibilidad"
            value={visibilityFilter}
            onChange={(e) =>
              setVisibilityFilter(e.target.value as "ALL" | "PUBLIC" | "PRIVATE")
            }
            className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="ALL">Públicos y Privados</option>
            <option value="PUBLIC">Solo Públicos</option>
            <option value="PRIVATE">Solo Privados</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table className="standings-table">
          <thead>
            <tr>
              <th>Torneo y Disciplina</th>
              <th>Formato</th>
              <th>Estado</th>
              <th>Visibilidad</th>
              <th>Cupos</th>
              <th>Acciones de Ciclo de Vida</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-[var(--text-muted)]">
                  No hay torneos que coincidan con los filtros seleccionados.
                </td>
              </tr>
            ) : (
              filtered.map((t) => {
                const status = t.getStatus();
                const statusBadge = STATUS_BADGES[status];
                const meta = DISCIPLINE_CATALOG[t.disciplineId];
                const participantsCount = t.getParticipants().length;
                const fillPct = Math.min(
                  100,
                  Math.round((participantsCount / Math.max(1, t.capacity.max)) * 100)
                );

                return (
                  <tr key={t.id}>
                    <th scope="row">
                      <div className="flex items-center gap-3">
                        <DisciplineLogo disciplineId={t.disciplineId} size={30} />
                        <div>
                          <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                            {t.name}
                          </p>
                          <p className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                            {meta.name} · {t.id}
                          </p>
                        </div>
                      </div>
                    </th>

                    <td data-label="Formato">
                      <span className="block font-semibold text-[var(--text-primary)]">
                        {TOURNAMENT_FORMAT_LABELS[t.format]}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {SERIES_FORMAT_LABELS[t.seriesFormat]}
                      </span>
                    </td>

                    <td data-label="Estado">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${statusBadge.className}`}
                      >
                        {status === "IN_PROGRESS" && (
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent-live)]" />
                        )}
                        {statusBadge.label}
                      </span>
                    </td>

                    <td data-label="Visibilidad">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${
                          t.getIsPublished() ? "badge-live" : "badge-draft"
                        }`}
                      >
                        {t.getIsPublished() ? (
                          <>
                            <Eye className="h-3 w-3" />
                            Público
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" />
                            Privado
                          </>
                        )}
                      </span>
                    </td>

                    <td data-label="Cupos" className="tabular-nums">
                      <div className="w-28 space-y-1">
                        <div className="flex justify-between font-mono text-[11px] font-semibold">
                          <span>
                            {participantsCount}/{t.capacity.max}
                          </span>
                          <span>{fillPct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent-esports)]"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td data-label="Acciones">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTogglePublish(t)}
                          title={t.getIsPublished() ? "Ocultar del Hub" : "Publicar en Hub"}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
                        >
                          {t.getIsPublished() ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                              Ocultar
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5 text-[var(--accent-live)]" />
                              Publicar
                            </>
                          )}
                        </button>

                        {status === "DRAFT" && (
                          <button
                            type="button"
                            onClick={() => onOpenRegistration(t)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-esports)]/45 bg-[var(--accent-esports)]/12 px-2.5 py-1.5 text-[11px] font-bold text-[var(--accent-esports)] transition hover:bg-[var(--accent-esports)]/22"
                          >
                            <Unlock className="h-3.5 w-3.5" />
                            Abrir Inscripciones
                          </button>
                        )}

                        {status === "IN_PROGRESS" && (
                          <>
                            <button
                              type="button"
                              onClick={() => onPause(t)}
                              className="badge-paused inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition hover:opacity-90"
                            >
                              <Pause className="h-3.5 w-3.5" />
                              Pausar
                            </button>
                            <button
                              type="button"
                              onClick={() => onFinalize(t)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B2C] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#EA580C]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Finalizar
                            </button>
                          </>
                        )}

                        {status === "PAUSED" && (
                          <button
                            type="button"
                            onClick={() => onResume(t)}
                            className="badge-live inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition hover:opacity-90"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Reanudar
                          </button>
                        )}

                        <Link
                          href={`/torneos/${t.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--accent-esports)] transition hover:border-[var(--accent-esports)]"
                        >
                          Abrir Gestión
                          <ExternalLink className="h-3 w-3" />
                        </Link>

                        {confirmDeleteId === t.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDelete(t);
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[var(--border-subtle)] px-2 py-1.5 text-[11px] font-bold text-[var(--text-secondary)]"
                            >
                              No
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(t.id)}
                            title="Eliminar torneo moderado"
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-400 transition hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

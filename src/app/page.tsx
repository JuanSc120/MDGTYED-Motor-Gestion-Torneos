"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Gamepad2,
  Plus,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  SERIES_FORMAT_LABELS,
  TOURNAMENT_FORMAT_LABELS,
} from "@/domain/entities/types";
import { Navbar } from "./components/Navbar";
import { STATUS_BADGES } from "./components/types";
import { useActiveRole, useMdgtyedContainer } from "./components/useMdgtyedStore";

type CategoryFilter = "ALL" | DisciplineCategory;

export default function DashboardPage() {
  const [role, setRole] = useActiveRole();
  const { container, listSummaries } = useMdgtyedContainer();
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const summaries = useMemo(() => {
    const all = listSummaries(role);
    if (filter === "ALL") return all;
    return all.filter((t) => t.category === filter);
  }, [listSummaries, role, filter]);

  const counts = useMemo(() => {
    const all = listSummaries(role);
    return {
      all: all.length,
      sports: all.filter((t) => t.category === "TRADITIONAL_SPORT").length,
      esports: all.filter((t) => t.category === "ESPORTS").length,
    };
  }, [listSummaries, role]);

  return (
    <div className="min-h-screen bg-[#0a0e17] text-slate-100">
      <Navbar role={role} onRoleChange={setRole} />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <section className="relative overflow-hidden rounded-2xl border border-[#243047] bg-gradient-to-br from-[#111827] via-[#0f172a] to-[#0b1322] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <span>Arquitectura Limpia · Builder · State · Strategy</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
                Centro de Competiciones Multideporte y Esports
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                Configura ligas tradicionales o brackets profesionales estilo VCT con
                reglas intercambiables en tiempo real, planillero en vivo y estadísticas
                individuales (Goles, Puntos y KDA).
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {role === "ORGANIZER" ? (
                <Link
                  href="/torneos/crear"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-xl shadow-emerald-500/20 transition hover:bg-emerald-400"
                >
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                  + Crear Nuevo Torneo
                </Link>
              ) : (
                <span className="inline-flex items-center rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200">
                  Cambia el rol a Organizador para crear torneos
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filtrar torneos por categoría"
              className="inline-flex flex-wrap gap-2 rounded-xl border border-[#243047] bg-[#111827] p-1.5"
            >
              {(
                [
                  { id: "ALL", label: `Todos (${counts.all})`, icon: Swords },
                  {
                    id: "TRADITIONAL_SPORT",
                    label: `Deportes Tradicionales (${counts.sports})`,
                    icon: Trophy,
                  },
                  {
                    id: "ESPORTS",
                    label: `Esports / Videojuegos (${counts.esports})`,
                    icon: Gamepad2,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                      active
                        ? "bg-emerald-500 text-slate-950 shadow-sm"
                        : "text-slate-300 hover:bg-[#1a2438] hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!container ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-52 animate-pulse rounded-2xl border border-[#243047] bg-[#111827]"
                />
              ))}
            </div>
          ) : summaries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#2c3b57] bg-[#111827]/70 p-12 text-center">
              <p className="text-base font-semibold text-slate-200">
                No hay torneos visibles en esta categoría.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {role === "ORGANIZER"
                  ? "Crea tu primer torneo usando el asistente interactivo de 5 pasos."
                  : "No hay torneos públicos disponibles para mostrar."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {summaries.map((item) => {
                const meta = DISCIPLINE_CATALOG[item.disciplineId];
                const badge = STATUS_BADGES[item.status];
                const isEsport = item.category === "ESPORTS";

                return (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between rounded-2xl border border-[#243047] bg-[#111827] p-5 transition hover:border-emerald-500/50 hover:bg-[#141d2f]"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                              isEsport
                                ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                                : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                            }`}
                          >
                            {isEsport ? (
                              <Gamepad2 className="h-3.5 w-3.5" />
                            ) : (
                              <Trophy className="h-3.5 w-3.5" />
                            )}
                            {meta.name}
                          </span>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div>
                        <h2 className="text-lg font-extrabold text-white transition group-hover:text-emerald-300">
                          {item.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Org: {item.organizer}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#1e293b] bg-[#0b101b] p-3 text-xs">
                        <div>
                          <span className="block text-[10px] font-semibold uppercase text-slate-500">
                            Formato
                          </span>
                          <span className="font-semibold text-slate-200">
                            {TOURNAMENT_FORMAT_LABELS[item.format]}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold uppercase text-slate-500">
                            Series
                          </span>
                          <span className="font-semibold text-slate-200">
                            {SERIES_FORMAT_LABELS[item.seriesFormat]}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#1e293b] pt-4">
                      <div className="flex items-center gap-3 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Users className="h-3.5 w-3.5 text-emerald-400" />
                          {item.participantCount} / {item.maxParticipants}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-slate-400"
                          title={item.isPublished ? "Público" : "Privado"}
                        >
                          {item.isPublished ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                          )}
                          {item.isPublished ? "Público" : "Privado"}
                        </span>
                      </div>

                      <Link
                        href={`/torneos/${item.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d283d] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 hover:text-slate-950"
                      >
                        Abrir
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Gamepad2,
  Layers,
  Plus,
  ShieldAlert,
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
import {
  DISCIPLINE_ACCENT_HEX,
  DisciplineLogo,
} from "@/components/branding/DisciplineLogo";
import { PatternBadge } from "@/components/branding/PatternBadge";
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
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <Navbar role={role} onRoleChange={setRole} />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {role !== "ORGANIZER" && (
          <div className="flex items-center gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-sky-400" />
            <span>
              {role === "SPECTATOR"
                ? "Modo Espectador / Participante activo: vista 100 % de solo lectura sobre competiciones publicadas."
                : "Modo Planillero / Árbitro activo: puedes operar encuentros en vivo dentro de cada torneo; la creación y configuración estructural está reservada al Organizador."}
            </span>
          </div>
        )}

        <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0F1623] p-6 sm:p-8">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-15 blur-3xl"
            style={{ background: "radial-gradient(circle, #10B981, transparent 70%)" }}
          />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#090D16] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <Layers className="h-3.5 w-3.5" />
                  Clean Architecture
                </span>
                <PatternBadge pattern="Builder" />
                <PatternBadge pattern="State" />
                <PatternBadge pattern="Strategy" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
                Centro de Competiciones Multideporte y Esports
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                Plataforma competitiva de transmisión y gestión deportiva con brackets
                conectados estilo VCT, escudos vectoriales personalizados, planillero en vivo
                y cálculo estadístico intercambiable en tiempo real.
              </p>
            </div>

            {role === "ORGANIZER" && (
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/torneos/crear"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-xl shadow-emerald-500/20 transition hover:bg-emerald-400"
                >
                  <Plus className="h-5 w-5 stroke-[2.5]" />
                  Crear Nuevo Torneo
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filtrar torneos por categoría"
              className="inline-flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#0F1623] p-1.5"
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
                    className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold tabular-nums transition ${
                      active
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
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
                  className="h-56 animate-pulse rounded-2xl border border-white/10 bg-[#0F1623]"
                />
              ))}
            </div>
          ) : summaries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#0F1623] p-12 text-center">
              <p className="text-base font-semibold text-slate-200">
                No hay torneos visibles en esta categoría.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {role === "ORGANIZER"
                  ? "Crea un torneo usando el asistente modular de 5 pasos."
                  : "No hay torneos públicos disponibles para mostrar."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {summaries.map((item, idx) => {
                const meta = DISCIPLINE_CATALOG[item.disciplineId];
                const badge = STATUS_BADGES[item.status];
                const accent = DISCIPLINE_ACCENT_HEX[item.disciplineId];

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: idx * 0.04 }}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0F1623] p-5 transition hover:border-white/25"
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: accent }}
                    />

                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <DisciplineLogo disciplineId={item.disciplineId} size={42} />
                          <div>
                            <span
                              className="block text-[10px] font-black uppercase tracking-wider"
                              style={{ color: accent }}
                            >
                              {meta.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {item.category === "ESPORTS" ? "Esports" : "Deporte"}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div>
                        <h2 className="text-lg font-extrabold text-white transition group-hover:text-cyan-200">
                          {item.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Org: {item.organizer}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#090D16] p-3 text-xs">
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

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                      <div className="flex items-center gap-3 text-xs text-slate-300 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Users className="h-3.5 w-3.5" style={{ color: accent }} />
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
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131B2E] px-3 py-1.5 text-xs font-bold text-white transition hover:border-white/30 hover:bg-white hover:text-slate-950"
                      >
                        Abrir
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

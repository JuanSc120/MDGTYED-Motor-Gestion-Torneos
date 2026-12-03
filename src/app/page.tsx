"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Gamepad2,
  GitBranch,
  Layers,
  LogIn,
  MapPin,
  Plus,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  DISCIPLINE_CATALOG,
  DisciplineCategory,
  SERIES_FORMAT_LABELS,
  TOURNAMENT_FORMAT_LABELS,
  TournamentFormat,
} from "@/domain/entities/types";
import {
  DISCIPLINE_ACCENT_HEX,
  DisciplineLogo,
  FormatDiagramSvg,
  PartnerLogosStrip,
  TournamentEmblem,
} from "@/components/BrandLogos";
import { DisciplineBackdrop } from "@/components/DisciplineBackdrop";
import { TeamCrest } from "@/components/TeamCrest";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { HeroInteractiveBracket } from "./components/HeroInteractiveBracket";
import { Navbar } from "./components/Navbar";
import { STATUS_BADGES } from "./components/types";
import { useAuthSession, useTournamentsFeed } from "./components/useMdgtyedStore";

type CategoryFilter = "ALL" | "MINE" | DisciplineCategory;
type FormatCatalogTab = "BASIC" | "ADVANCED";

interface FormatCatalogItem {
  id: string;
  builderFormat: TournamentFormat;
  tier: FormatCatalogTab;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
}

const FORMAT_CATALOG: readonly FormatCatalogItem[] = [
  {
    id: "single",
    builderFormat: "SINGLE_ELIMINATION",
    tier: "BASIC",
    title: "Eliminación Directa",
    subtitle: "Single Elimination",
    description:
      "Cuadro clásico de llaves con siembra automática y pases BYE para potencias impares.",
    badge: "Rápido",
  },
  {
    id: "round_robin",
    builderFormat: "ROUND_ROBIN",
    tier: "BASIC",
    title: "Todos contra Todos",
    subtitle: "Round Robin / Liga",
    description:
      "Calendario por algoritmo de rotación Berger con 1 o 2 vueltas y tabla en vivo.",
    badge: "Ligas",
  },
  {
    id: "leaderboard",
    builderFormat: "ROUND_ROBIN",
    tier: "BASIC",
    title: "Tabla de Clasificación",
    subtitle: "Leaderboard & Puntos",
    description:
      "Clasificación ordenada por estrategias intercambiables de puntuación y desempate.",
    badge: "Ranking",
  },
  {
    id: "double",
    builderFormat: "DOUBLE_ELIMINATION",
    tier: "ADVANCED",
    title: "Doble Eliminación",
    subtitle: "Upper / Lower Bracket",
    description:
      "Cuadro profesional estilo VCT: caída automática al Lower Bracket y Grand Final.",
    badge: "Esports Pro",
  },
  {
    id: "swiss",
    builderFormat: "SWISS_STAGE",
    tier: "ADVANCED",
    title: "Sistema Suizo",
    subtitle: "Swiss Stage (W-L)",
    description:
      "Emparejamiento dinámico ronda a ronda entre equipos con idéntico récord sin rematches.",
    badge: "Dinámico",
  },
  {
    id: "groups_playoffs",
    builderFormat: "GROUPS_PLAYOFFS",
    tier: "ADVANCED",
    title: "Fase de Grupos + Playoffs",
    subtitle: "Mundial / Champions Style",
    description:
      "Grupos balanceados que clasifican automáticamente hacia llaves eliminatorias finales.",
    badge: "Híbrido",
  },
];

export default function DashboardPage() {
  const { role, session } = useAuthSession();
  const { loading, summaries: allSummaries } = useTournamentsFeed();
  const [filter, setFilter] = useState<CategoryFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [formatTab, setFormatTab] = useState<FormatCatalogTab>("BASIC");
  const [welcomeBanner, setWelcomeBanner] = useState<{
    role: string;
    userName: string;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("mdgtyed_login_welcome");
      if (!raw) return;
      const parsed = JSON.parse(raw) as { role: string; userName: string };
      if (parsed?.userName && parsed?.role) {
        setWelcomeBanner(parsed);
      }
      window.sessionStorage.removeItem("mdgtyed_login_welcome");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const summaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSummaries.filter((t) => {
      if (filter === "MINE") {
        if (!t.isOwner && t.effectiveRole !== "SCOREKEEPER") return false;
      } else if (filter !== "ALL" && t.category !== filter) {
        return false;
      }
      if (!q) return true;
      const meta = DISCIPLINE_CATALOG[t.disciplineId];
      return (
        t.name.toLowerCase().includes(q) ||
        t.organizer.toLowerCase().includes(q) ||
        meta.name.toLowerCase().includes(q) ||
        (t.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [allSummaries, filter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: allSummaries.length,
      mine: allSummaries.filter((t) => t.isOwner || t.effectiveRole === "SCOREKEEPER").length,
      sports: allSummaries.filter((t) => t.category === "TRADITIONAL_SPORT").length,
      esports: allSummaries.filter((t) => t.category === "ESPORTS").length,
    }),
    [allSummaries]
  );

  const visibleFormats = useMemo(
    () => FORMAT_CATALOG.filter((f) => f.tier === formatTab),
    [formatTab]
  );

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar
        role={role}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="mx-auto max-w-[1440px] space-y-14 px-4 py-8 sm:px-6 lg:px-10">
        {welcomeBanner && (
          <div
            role="status"
            className="badge-live flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold"
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                Bienvenido, <strong>{welcomeBanner.userName}</strong>. Sesión verificada con
                acceso de{" "}
                <strong>
                  {welcomeBanner.role === "ADMIN"
                    ? "Administrador Global"
                    : "Organizador de Torneos"}
                </strong>
                .
              </span>
            </div>
            <button
              type="button"
              onClick={() => setWelcomeBanner(null)}
              aria-label="Cerrar bienvenida"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {!session && (
          <div className="badge-open flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-medium">
            <div className="flex items-center gap-3">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--accent-esports)]" />
              <span>
                Explora competiciones públicas en tiempo real o inicia sesión gratis para crear,
                administrar y operar tus propios torneos deportivos o de Esports.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/registro"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-esports)]"
              >
                Registrarse Gratis
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#FF6B2C] px-3 py-1 font-bold text-white transition hover:bg-[#EA580C]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Iniciar Sesión
              </Link>
            </div>
          </div>
        )}

        {/* 1. SPLIT HERO WITH LIVE INTERACTIVE BRACKET */}
        <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge-open inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider">
                <Layers className="h-3.5 w-3.5" />
                CLEAN ARCHITECTURE · BUILDER · STATE · STRATEGY
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold uppercase leading-[1.08] tracking-tight text-[var(--text-primary)] sm:text-5xl">
              GESTIÓN DE TORNEOS DEPORTIVOS Y ESPORTS{" "}
              <span className="bg-gradient-to-r from-[#FF6B2C] to-[#EA580C] bg-clip-text text-transparent">
                SIN LÍMITES
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Motor competitivo multideporte en TypeScript estricto y Next.js. Construye
              ligas, grupos o cuadros de doble eliminación estilo VCT con planillero en
              tiempo real, desempates configurables y estadísticas por jugador.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={session ? "/torneos/crear" : "/login?next=/torneos/crear"}
                className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#FF6B2C] px-6 py-3 text-sm font-extrabold text-white shadow-[0_8px_24px_-6px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Crear Torneo Gratis
              </Link>

              <Link
                href={session ? "/torneos/crear?format=DOUBLE_ELIMINATION" : "#formatos"}
                className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-bold text-[var(--text-primary)] shadow-[var(--shadow-card)] transition hover:border-[var(--accent-esports)] hover:text-[var(--accent-esports)]"
              >
                <GitBranch className="h-4 w-4 text-[var(--accent-esports)]" />
                Probar Generador de Cuadrantes
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-t border-[var(--border-subtle)] pt-5 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-live)]" />
                <strong className="text-[var(--text-primary)]">{counts.all}</strong> Torneos Activos
              </span>
              <span>
                <strong className="text-[var(--text-primary)]">18+</strong> Clubes con Insignia SVG
              </span>
              <span>
                <strong className="text-[var(--text-primary)]">10</strong> Disciplinas Soportadas
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroInteractiveBracket />
          </div>
        </section>

        {/* 2. ACTIVE TOURNAMENTS EXPLORER WITH REAL PHOTOGRAPHY BANNERS */}
        <section id="explorar-torneos" className="space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                Explorador de Torneos Activos
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Competiciones de comunidades, ligas locales y circuitos Esports listos para
                operar o consultar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative sm:hidden">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar torneo..."
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs text-[var(--text-primary)]"
                />
              </div>

              <div
                role="tablist"
                aria-label="Filtrar torneos por categoría"
                className="inline-flex flex-wrap gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-[var(--shadow-card)]"
              >
                {(
                  [
                    { id: "ALL", label: `Todos (${counts.all})`, icon: Swords },
                    ...(session
                      ? [
                          {
                            id: "MINE" as const,
                            label: `Mis Torneos (${counts.mine})`,
                            icon: ShieldCheck,
                          },
                        ]
                      : []),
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
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                        active
                          ? "bg-[#FF6B2C] text-white"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : summaries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                No se encontraron torneos con ese filtro.
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Ajusta la búsqueda o crea una nueva competición desde el asistente.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {summaries.map((item, idx) => {
                const meta = DISCIPLINE_CATALOG[item.disciplineId];
                const badge = STATUS_BADGES[item.status];
                const accent = DISCIPLINE_ACCENT_HEX[item.disciplineId];
                const fillPct = Math.min(
                  100,
                  Math.round((item.participantCount / Math.max(1, item.maxParticipants)) * 100)
                );

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.04 }}
                    className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition hover:border-[var(--accent-esports)]"
                  >
                    <div>
                      {/* Real Action Photography Card Banner Header */}
                      <div className="relative flex h-44 flex-col justify-between overflow-hidden border-b border-[var(--border-subtle)] p-4">
                        <DisciplineBackdrop
                          disciplineId={item.disciplineId}
                          hoverZoom
                          overlayClassName="bg-gradient-to-t from-black/85 via-black/45 to-black/20"
                        />

                        <div className="relative z-10 flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <TournamentEmblem
                              tournamentId={item.id}
                              disciplineId={item.disciplineId}
                              size={40}
                            />
                            <DisciplineLogo disciplineId={item.disciplineId} size={32} />
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {item.isOwner && (
                              <span className="rounded-full border border-[#FF6B2C]/60 bg-[#FF6B2C]/90 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                                Tuyo
                              </span>
                            )}
                            {!item.isOwner && item.effectiveRole === "SCOREKEEPER" && (
                              <span className="rounded-full border border-cyan-400/60 bg-cyan-950/85 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cyan-200">
                                Planillero
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase backdrop-blur-md ${
                                item.status === "IN_PROGRESS"
                                  ? "border-emerald-400/50 bg-emerald-950/80 text-emerald-200"
                                  : item.status === "REGISTRATION_OPEN"
                                    ? "border-sky-400/50 bg-sky-950/80 text-sky-200"
                                    : "border-white/25 bg-black/70 text-white"
                              }`}
                            >
                              {item.status === "IN_PROGRESS" && (
                                <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />
                              )}
                              {badge.label}
                            </span>
                          </div>
                        </div>

                        <div className="relative z-10">
                          <span
                            className="inline-block rounded bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs"
                            style={{ color: "#FFFFFF" }}
                          >
                            {meta.name} · {item.category === "ESPORTS" ? "ESPORTS" : "DEPORTE"}
                          </span>
                          <h3 className="mt-1 font-display text-lg font-bold leading-snug text-white drop-shadow-sm transition group-hover:text-cyan-200">
                            {item.name}
                          </h3>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="space-y-4 p-5">
                        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                          <span>Org: <strong className="text-[var(--text-primary)]">{item.organizer}</strong></span>
                          {item.prizePool && (
                            <span className="font-mono text-[11px] font-bold text-[var(--accent-primary)]">
                              {item.prizePool}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
                            <span>{item.dateRange ?? "Temporada 2026"}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                            <span>{item.location ?? "Bogotá, CO"}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-semibold text-[var(--text-primary)]">
                            {TOURNAMENT_FORMAT_LABELS[item.format]}
                          </span>
                          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-semibold text-[var(--accent-esports)]">
                            {SERIES_FORMAT_LABELS[item.seriesFormat]}
                          </span>
                        </div>

                        {/* Capacity Bar */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs tabular-nums">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
                              <Users className="h-3.5 w-3.5 text-[var(--accent-live)]" />
                              {item.participantCount}/{item.maxParticipants} equipos
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[var(--text-primary)]">
                              {fillPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${fillPct}%`, backgroundColor: accent }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                        {item.isPublished ? (
                          <>
                            <Eye className="h-3.5 w-3.5 text-[var(--accent-live)]" />
                            Público
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                            Privado
                          </>
                        )}
                      </span>

                      <Link
                        href={`/torneos/${item.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[#FF6B2C] hover:bg-[#FF6B2C] hover:text-white"
                      >
                        Abrir Torneo
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. VISUAL COMPETITION FORMATS CATALOG */}
        <section id="formatos" className="space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-esports)]">
                  FIXTURE GENERATORS
                </span>
                <PatternBadge pattern="Builder" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                Catálogo Visual de Formatos de Competición
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Haz clic en cualquier formato para abrir el <code>TournamentWizard</code> con
                esa estructura preseleccionada.
              </p>
            </div>

            <div className="inline-flex gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-[var(--shadow-card)]">
              <button
                type="button"
                onClick={() => setFormatTab("BASIC")}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                  formatTab === "BASIC"
                    ? "bg-[var(--accent-esports)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Formatos Básicos
              </button>
              <button
                type="button"
                onClick={() => setFormatTab("ADVANCED")}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition ${
                  formatTab === "ADVANCED"
                    ? "bg-[var(--accent-esports)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Formatos Avanzados
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {visibleFormats.map((fmt) => (
              <Link
                key={fmt.id}
                href={`/torneos/crear?format=${fmt.builderFormat}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] transition hover:border-[#FF6B2C]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="badge-open rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {fmt.badge}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--text-secondary)] transition group-hover:translate-x-1 group-hover:text-[#FF6B2C]" />
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                    <FormatDiagramSvg
                      format={fmt.id === "leaderboard" ? "LEADERBOARD" : fmt.builderFormat}
                    />
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                      {fmt.title}
                    </h3>
                    <p className="font-mono text-[11px] text-[var(--text-secondary)]">{fmt.subtitle}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {fmt.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs font-bold text-[var(--accent-primary)]">
                  Usar este formato en Wizard →
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. NUMBERED BENTO GRID 01 TO 06 */}
        <section id="funcionalidades" className="space-y-6">
          <div className="border-b border-[var(--border-subtle)] pb-4">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                CAPACIDADES DEL MOTOR
              </span>
              <PatternBadge pattern="State" />
              <PatternBadge pattern="Strategy" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Suite Operativa Completa (01 — 06)
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Cada módulo está desacoplado de la vista mediante Clean Architecture y validado
              con pruebas unitarias.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {/* 01 */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">01</span>
                  <PatternBadge pattern="Builder" />
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[var(--text-primary)]">
                  Generador Automático de Llaves y Grupos
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Distribución por cabezas de serie y avance automático a playoffs.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-[11px]">
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] font-bold text-[var(--accent-live)]">
                    GRUPO A
                  </span>
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <TeamCrest tag="SAB" primaryColor="#10B981" secondaryColor="#064E3B" crestStyle="shield" crestIcon="lion" size={18} />
                    <span>Atl. Sabana</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <TeamCrest tag="MON" primaryColor="#06B6D4" secondaryColor="#0F172A" crestStyle="shield" crestIcon="eagle" size={18} />
                    <span>Monserrate</span>
                  </div>
                </div>
                <div className="space-y-1.5 border-l border-[var(--border-subtle)] pl-2.5">
                  <span className="block font-mono text-[10px] font-bold text-[var(--accent-esports)]">
                    GRUPO B
                  </span>
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <TeamCrest tag="RCAP" primaryColor="#F59E0B" secondaryColor="#1E293B" crestStyle="crest" crestIcon="crown" size={18} />
                    <span>Real Capital</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <TeamCrest tag="BOG" primaryColor="#EF4444" secondaryColor="#18181B" crestStyle="crest" crestIcon="classic" size={18} />
                    <span>Bogotá Utd</span>
                  </div>
                </div>
              </div>
            </article>

            {/* 02 */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">02</span>
                  <PatternBadge pattern="Strategy" />
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[var(--text-primary)]">
                  Clasificación y Tabla en Vivo
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Recálculo inmediato de puntos y criterios ordenados de desempate.
                </p>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 font-mono text-[10px] tabular-nums">
                <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] pb-1 font-bold text-[var(--text-secondary)]">
                  <span className="col-span-2">CLUB</span>
                  <span>PJ</span>
                  <span>PG</span>
                  <span>PE</span>
                  <span>DG</span>
                  <span className="text-right">PTS</span>
                </div>
                <div className="grid grid-cols-7 py-1 text-[var(--text-primary)]">
                  <span className="col-span-2 font-bold text-[var(--accent-live)]">1. SAB</span>
                  <span>3</span>
                  <span>2</span>
                  <span>1</span>
                  <span>+4</span>
                  <span className="text-right font-bold text-[var(--accent-live)]">7</span>
                </div>
                <div className="grid grid-cols-7 py-1 text-[var(--text-secondary)]">
                  <span className="col-span-2 font-bold text-[var(--text-primary)]">2. RCAP</span>
                  <span>3</span>
                  <span>2</span>
                  <span>0</span>
                  <span>+2</span>
                  <span className="text-right font-bold text-[var(--text-primary)]">6</span>
                </div>
              </div>
            </article>

            {/* 03 */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">03</span>
                  <PatternBadge pattern="Strategy" />
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[var(--text-primary)]">
                  Estadísticas Individuales de Jugadores
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Goleadores, asistencias, tarjetas disciplinarias y rating K/D/A Esports.
                </p>
              </div>
              <div className="mt-4 space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-primary)]">KRY_Vex · Kryon</span>
                  <span className="badge-open rounded border px-2 py-0.5 font-mono text-[10px] font-bold">
                    KDA 2.50
                  </span>
                </div>
                <div className="flex items-center justify-between text-[var(--text-secondary)]">
                  <span>Camilo Pardo · Atl. Sabana</span>
                  <span className="font-mono text-[11px] font-bold text-[var(--accent-live)]">
                    4 Goles · 2 Asist.
                  </span>
                </div>
              </div>
            </article>

            {/* 04 */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">04</span>
                  <PatternBadge pattern="Patrón State + Strategy" />
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[var(--text-primary)]">
                  Planillero en Vivo y Actas Oficiales
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Máquina de estados del encuentro con suspensión, recuperación y corrección.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs tabular-nums">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[var(--accent-live)]" />
                  <span className="font-bold text-[var(--text-primary)]">KRY 2 - 1 AETH</span>
                </div>
                <span className="badge-live rounded border px-2 py-0.5 font-mono text-[10px] font-bold">
                  OFICIAL
                </span>
              </div>
            </article>

            {/* 05 */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">05</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[var(--accent-esports)]">
                    <Share2 className="h-3 w-3" />
                    EXPORT
                  </span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[var(--text-primary)]">
                  Gráficos y Exportación Broadcast
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Tarjetas de marcador final listas para compartir, CSV, JSON y vista PDF.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-lg border border-[#FF6B2C]/40 bg-[var(--bg-elevated)] px-4 py-3">
                <TeamCrest tag="SAB" primaryColor="#10B981" secondaryColor="#064E3B" crestStyle="shield" crestIcon="lion" size={28} />
                <div className="text-center">
                  <span className="block font-mono text-[9px] font-bold uppercase text-[var(--accent-primary)]">
                    FINAL SCORE
                  </span>
                  <span className="font-mono text-base font-black text-[var(--text-primary)] tabular-nums">
                    3 - 1
                  </span>
                </div>
                <TeamCrest tag="BOG" primaryColor="#EF4444" secondaryColor="#18181B" crestStyle="crest" crestIcon="classic" size={28} />
              </div>
            </article>

            {/* 06 */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">06</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[var(--accent-live)]">
                    <Award className="h-3 w-3" />
                    RBAC
                  </span>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-[var(--text-primary)]">
                  Patrocinadores y Perfil de Organizador
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Portal público de solo lectura con marcas aliadas, podio y auditoría.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-live)]" />
                  <span className="font-semibold text-[var(--text-primary)]">HyperCore · Verified</span>
                </div>
                <span className="font-mono text-[10px] text-[var(--text-secondary)]">4 Partners</span>
              </div>
            </article>
          </div>
        </section>

        {/* 5. PARTNER LOGOS STRIP */}
        <PartnerLogosStrip />
      </main>
    </div>
  );
}

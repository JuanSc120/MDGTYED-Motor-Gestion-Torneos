"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Gamepad2,
  Lock,
  Pause,
  Play,
  Plus,
  Sparkles,
  Swords,
  Table2,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import {
  DISCIPLINE_CATALOG,
  MatchEventType,
  MatchPeriod,
  SERIES_FORMAT_LABELS,
  ScoringStrategyKey,
  TOURNAMENT_FORMAT_LABELS,
  TieBreakStrategyKey,
} from "@/domain/entities/types";
import { DomainError } from "@/domain/errors/DomainError";
import type {
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";
import type { StandingEntry } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import type { AuditLogEntry } from "@/infrastructure/repositories/InMemoryAuditRepository";
import { BracketView } from "@/app/components/BracketView";
import { MatchControlPanel } from "@/app/components/MatchControlPanel";
import { Navbar } from "@/app/components/Navbar";
import { StandingsTable } from "@/app/components/StandingsTable";
import { StatisticsPanel } from "@/app/components/StatisticsPanel";
import { STATUS_BADGES } from "@/app/components/types";
import { useActiveRole, useMdgtyedContainer } from "@/app/components/useMdgtyedStore";

type DetailTab = "bracket" | "standings" | "stats" | "audit";

export default function TournamentDetailPage() {
  const params = useParams<{ id: string }>();
  const tournamentId = params?.id ?? "";

  const [role, setRole] = useActiveRole();
  const { container, revision, refresh, getSerialized } = useMdgtyedContainer();

  const [activeTab, setActiveTab] = useState<DetailTab>("bracket");
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>("ALL");
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamPlayers, setNewTeamPlayers] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const actor =
    role === "ORGANIZER"
      ? "Organizador MDGTYED"
      : role === "REFEREE"
        ? "Planillero / Árbitro"
        : "Espectador";

  const serialized = useMemo(
    () => (container && tournamentId ? getSerialized(tournamentId) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [container, tournamentId, getSerialized, revision]
  );

  const domainTournament = useMemo(
    () => (container && tournamentId ? container.tournamentRepo.findById(tournamentId) ?? null : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [container, tournamentId, revision]
  );

  const runAction = (fn: () => void, successText?: string) => {
    setErrorMessage("");
    setStatusMessage("");
    try {
      fn();
      refresh();
      if (successText) {
        setStatusMessage(successText);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Operación rechazada por reglas de dominio."
      );
    }
  };

  const viewComputed = useMemo((): {
    restricted: boolean;
    standings: StandingEntry[];
    teamStats: TeamStatistics[];
    playerStats: PlayerStatistics[];
    auditLog: AuditLogEntry[];
  } => {
    if (!container || !domainTournament) {
      return {
        restricted: false,
        standings: [],
        teamStats: [],
        playerStats: [],
        auditLog: [],
      };
    }

    try {
      const groupFilter =
        domainTournament.format === "GROUPS_PLAYOFFS" && selectedGroup !== "ALL"
          ? selectedGroup
          : undefined;
      const standings = container.standingsEngine.calculateStandings(domainTournament, {
        viewerRole: role,
        groupName: groupFilter,
      });
      const teamStats = container.standingsEngine.getTeamStatistics(domainTournament, role);
      const playerStats = container.standingsEngine.getPlayerStatistics(domainTournament, role);
      const auditLog =
        role === "SPECTATOR"
          ? []
          : [...container.auditService.getTournamentHistory(domainTournament.id)].reverse();
      return { restricted: false, standings, teamStats, playerStats, auditLog };
    } catch (err) {
      if (err instanceof DomainError && err.code === "AUTHORIZATION_ERROR") {
        return {
          restricted: true,
          standings: [],
          teamStats: [],
          playerStats: [],
          auditLog: [],
        };
      }
      throw err;
    }
  }, [container, domainTournament, role, selectedGroup]);

  if (!container) {
    return (
      <div className="min-h-screen bg-[#0a0e17] text-slate-100">
        <Navbar role={role} onRoleChange={setRole} />
        <main className="mx-auto max-w-7xl px-4 py-8">
          <div className="h-64 animate-pulse rounded-2xl border border-[#243047] bg-[#111827]" />
        </main>
      </div>
    );
  }

  if (!serialized || !domainTournament) {
    return (
      <div className="min-h-screen bg-[#0a0e17] text-slate-100">
        <Navbar role={role} onRoleChange={setRole} />
        <main className="mx-auto max-w-4xl space-y-4 px-4 py-12 text-center">
          <h1 className="text-2xl font-black text-white">Torneo no encontrado</h1>
          <p className="text-sm text-slate-400">
            No existe un torneo registrado con el identificador <code>{tournamentId}</code>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al Dashboard
          </Link>
        </main>
      </div>
    );
  }

  if (viewComputed.restricted) {
    return (
      <div className="min-h-screen bg-[#0a0e17] text-slate-100">
        <Navbar role={role} onRoleChange={setRole} />
        <main className="mx-auto max-w-4xl space-y-4 px-4 py-12">
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center">
            <Lock className="mx-auto h-10 w-10 text-rose-400" />
            <h1 className="mt-3 text-xl font-black text-white">
              Torneo Privado — Acceso Restringido
            </h1>
            <p className="mt-1 text-sm text-rose-200/80">
              Este torneo aún no ha sido publicado para espectadores. Cambia tu rol o
              solicita al Organizador habilitar su publicación.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const meta = DISCIPLINE_CATALOG[serialized.disciplineId];
  const statusBadge = STATUS_BADGES[serialized.state];
  const pendingMatchesCount = serialized.matches.filter(
    (m) => m.state !== "FINISHED"
  ).length;
  const availableGroups = Array.from(
    new Set(
      serialized.matches.map((m) => m.groupName).filter((g): g is string => Boolean(g))
    )
  ).sort();

  const stateExplanation = (() => {
    switch (serialized.state) {
      case "DRAFT":
        return "Torneo en Borrador: abre inscripciones antes de registrar equipos o generar el fixture.";
      case "REGISTRATION_OPEN":
        if (!serialized.registrationClosed) {
          return serialized.participants.length < serialized.capacity.min
            ? `Inscripciones abiertas: necesitas al menos ${serialized.capacity.min} participantes para cerrar inscripciones y generar el fixture (actual: ${serialized.participants.length}).`
            : "Inscripciones abiertas: cupo mínimo cumplido. Ya puedes cerrar inscripciones y generar el fixture.";
        }
        return serialized.matches.length === 0
          ? "Inscripciones cerradas: genera el fixture para habilitar el inicio del torneo."
          : "Fixture listo: inicia el torneo para habilitar la operación en vivo de los partidos.";
      case "IN_PROGRESS":
        return pendingMatchesCount > 0
          ? `Torneo En Curso: quedan ${pendingMatchesCount} encuentro(s) por finalizar antes de poder cerrar oficialmente el torneo.`
          : "Todos los encuentros han finalizado: ya puedes Finalizar Torneo.";
      case "PAUSED":
        return "Torneo Pausado: iniciar partidos, editar marcadores o registrar eventos está bloqueado hasta reanudar.";
      case "FINALIZED":
        return "Torneo Finalizado: estado terminal inmutable. Los resultados y reglas quedan sellados para auditoría.";
    }
  })();

  const handleRegisterParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const pId = `prt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const playerNames = newTeamPlayers
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const players = playerNames.map(
      (pl, idx) =>
        new Player({
          id: `${pId}_p${idx + 1}`,
          name: pl,
          participantId: pId,
          ign: meta.category === "ESPORTS" ? pl : undefined,
        })
    );
    runAction(() => {
      container.participantService.registerParticipant(
        serialized.id,
        new Participant({ id: pId, name: newTeamName.trim(), players }),
        actor,
        role
      );
      setNewTeamName("");
      setNewTeamPlayers("");
    }, `Participante "${newTeamName.trim()}" inscrito.`);
  };

  return (
    <div className="min-h-screen bg-[#0a0e17] text-slate-100">
      <Navbar role={role} onRoleChange={setRole} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-emerald-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Dashboard
          </Link>
        </div>

        {/* Tournament Header & State Control Bar */}
        <section className="space-y-4 rounded-2xl border border-[#243047] bg-[#111827] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase ${
                    meta.category === "ESPORTS"
                      ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {meta.category === "ESPORTS" ? (
                    <Gamepad2 className="h-3.5 w-3.5" />
                  ) : (
                    <Trophy className="h-3.5 w-3.5" />
                  )}
                  {meta.name}
                </span>
                <span
                  className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${statusBadge.className}`}
                >
                  {statusBadge.label}
                </span>
                <span className="rounded-md border border-[#243047] bg-[#0b101b] px-2 py-0.5 text-[11px] font-semibold text-slate-400">
                  v{serialized.version}
                </span>
              </div>

              <h1 className="text-2xl font-black text-white sm:text-3xl">
                {serialized.name}
              </h1>
              <p className="text-xs text-slate-400">
                Org: <strong className="text-slate-200">{serialized.organizer}</strong> ·{" "}
                {TOURNAMENT_FORMAT_LABELS[serialized.format]} ·{" "}
                {SERIES_FORMAT_LABELS[serialized.seriesFormat]} ·{" "}
                {serialized.participants.length}/{serialized.capacity.max} inscritos
              </p>
            </div>

            {role === "ORGANIZER" && (
              <div className="flex flex-wrap gap-2">
                {serialized.state === "DRAFT" && (
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () => container.tournamentService.openRegistration(serialized.id, actor, role),
                        "Inscripciones abiertas."
                      )
                    }
                    className="min-h-10 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950"
                  >
                    Abrir Inscripciones
                  </button>
                )}

                {serialized.state === "REGISTRATION_OPEN" && !serialized.registrationClosed && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            container.tournamentService.closeAndGenerateFixture(
                              serialized.id,
                              actor,
                              role
                            ),
                          "Inscripciones cerradas y fixture generado."
                        )
                      }
                      className="min-h-10 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950"
                    >
                      Cerrar Inscripciones y Generar Fixture
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            container.tournamentService.closeRegistration(
                              serialized.id,
                              actor,
                              role
                            ),
                          "Inscripciones cerradas."
                        )
                      }
                      className="min-h-10 rounded-xl border border-[#2c3b57] bg-[#0b101b] px-3.5 text-xs font-bold text-slate-200"
                    >
                      Solo Cerrar Inscripciones
                    </button>
                  </>
                )}

                {serialized.state === "REGISTRATION_OPEN" && serialized.registrationClosed && (
                  <>
                    {serialized.matches.length === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () =>
                              container.tournamentService.reopenRegistration(
                                serialized.id,
                                actor,
                                role
                              ),
                            "Inscripciones reabiertas."
                          )
                        }
                        className="min-h-10 rounded-xl border border-[#2c3b57] bg-[#0b101b] px-3.5 text-xs font-bold text-slate-200"
                      >
                        Reabrir Inscripciones
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            container.tournamentService.generateFixture(
                              serialized.id,
                              actor,
                              role
                            ),
                          "Fixture generado correctamente."
                        )
                      }
                      className="min-h-10 rounded-xl bg-cyan-400 px-4 text-xs font-extrabold text-slate-950"
                    >
                      {serialized.matches.length > 0 ? "Regenerar Fixture" : "Generar Fixture"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            container.tournamentService.startTournament(
                              serialized.id,
                              actor,
                              role
                            ),
                          "Torneo iniciado oficialmente."
                        )
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Iniciar Torneo
                    </button>
                  </>
                )}

                {serialized.state === "IN_PROGRESS" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            container.tournamentService.pauseTournament(
                              serialized.id,
                              actor,
                              role,
                              "Pausa operativa desde panel"
                            ),
                          "Torneo pausado."
                        )
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-slate-950"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      Pausar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            container.tournamentService.finalizeTournament(
                              serialized.id,
                              actor,
                              role
                            ),
                          "Torneo finalizado y sellado."
                        )
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-purple-500 px-4 text-xs font-extrabold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Finalizar Torneo
                    </button>
                  </>
                )}

                {serialized.state === "PAUSED" && (
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          container.tournamentService.resumeTournament(
                            serialized.id,
                            actor,
                            role
                          ),
                        "Torneo reanudado."
                      )
                    }
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-slate-950"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Reanudar
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      () =>
                        container.tournamentService.setPublished(
                          serialized.id,
                          !serialized.isPublished,
                          actor,
                          role
                        ),
                      serialized.isPublished ? "Torneo ocultado del portal." : "Torneo publicado."
                    )
                  }
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#2c3b57] bg-[#0b101b] px-3.5 text-xs font-bold text-slate-200"
                >
                  {serialized.isPublished ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Ocultar
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Publicar
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#1e293b] bg-[#0b101b] px-3.5 py-2.5 text-xs text-slate-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <span>{stateExplanation}</span>
          </div>

          {/* Quick Participant Management when REGISTRATION_OPEN & open */}
          {role === "ORGANIZER" &&
            serialized.state === "REGISTRATION_OPEN" &&
            !serialized.registrationClosed && (
              <div className="space-y-3 border-t border-[#1e293b] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                    <Users className="h-4 w-4 text-emerald-400" />
                    Inscripción de Participantes ({serialized.participants.length}/
                    {serialized.capacity.max})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          container.participantService.seedDemoParticipants(
                            serialized.id,
                            actor,
                            role
                          ),
                        "Participantes de prueba generados."
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Generar participantes de prueba
                  </button>
                </div>

                <form onSubmit={handleRegisterParticipant} className="grid gap-2.5 sm:grid-cols-12">
                  <input
                    type="text"
                    required
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="Nombre equipo / clan"
                    className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-3 text-xs text-white sm:col-span-4"
                  />
                  <input
                    type="text"
                    value={newTeamPlayers}
                    onChange={(e) => setNewTeamPlayers(e.target.value)}
                    placeholder="Jugadores separados por coma (opcional)"
                    className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-3 text-xs text-white sm:col-span-6"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg bg-emerald-500 px-3 text-xs font-extrabold text-slate-950 sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Inscribir
                  </button>
                </form>

                {serialized.participants.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {serialized.participants.map((p) => (
                      <span
                        key={p.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#243047] bg-[#0b101b] px-2.5 py-1 text-xs font-semibold text-slate-200"
                      >
                        {p.name} ({p.players.length})
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () =>
                                container.participantService.removeParticipant(
                                  serialized.id,
                                  p.id,
                                  actor,
                                  role
                                ),
                              `Participante ${p.name} retirado.`
                            )
                          }
                          aria-label={`Retirar ${p.name}`}
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
        </section>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-200"
          >
            {errorMessage}
          </div>
        )}
        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200"
          >
            {statusMessage}
          </div>
        )}

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Secciones del torneo"
          className="flex flex-wrap gap-2 rounded-2xl border border-[#243047] bg-[#111827] p-1.5"
        >
          {(
            [
              { id: "bracket", label: "Bracket / Encuentros", icon: Swords },
              { id: "standings", label: "Tabla de Posiciones", icon: Table2 },
              { id: "stats", label: "Estadísticas", icon: BarChart3 },
              { id: "audit", label: "Auditoría", icon: FileText },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:bg-[#1a2438] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        {activeTab === "bracket" && (
          <BracketView
            tournament={serialized}
            role={role}
            onSelectMatch={(matchId) => setSelectedMatchId(matchId)}
            onGenerateSwissRound={() =>
              runAction(
                () =>
                  container.participantService.generateSwissNextRound(
                    serialized.id,
                    actor,
                    role
                  ),
                "Nueva ronda suiza generada."
              )
            }
          />
        )}

        {activeTab === "standings" && (
          <div className="space-y-4">
            {serialized.format === "GROUPS_PLAYOFFS" && availableGroups.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedGroup("ALL")}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    selectedGroup === "ALL"
                      ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                      : "border-[#243047] bg-[#111827] text-slate-300"
                  }`}
                >
                  Tabla General
                </button>
                {availableGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGroup(g)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      selectedGroup === g
                        ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                        : "border-[#243047] bg-[#111827] text-slate-300"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}

            <StandingsTable
              tournament={serialized}
              standings={viewComputed.standings}
              role={role}
              onPreviewRules={(scoringKey: ScoringStrategyKey, tieBreakOrder: TieBreakStrategyKey[]) => {
                try {
                  return container.rulesService.previewRuleChange(serialized.id, {
                    scoringStrategyKey: scoringKey,
                    tieBreakOrder,
                  });
                } catch (err) {
                  setErrorMessage(
                    err instanceof Error ? err.message : "No se pudo previsualizar."
                  );
                  return null;
                }
              }}
              onApplyRules={(scoringKey, tieBreakOrder, reason) =>
                runAction(
                  () =>
                    container.rulesService.applyRuleChange(
                      serialized.id,
                      { scoringStrategyKey: scoringKey, tieBreakOrder },
                      actor,
                      role,
                      reason
                    ),
                  "Estrategias actualizadas y posiciones recalculadas."
                )
              }
            />
          </div>
        )}

        {activeTab === "stats" && (
          <StatisticsPanel
            tournament={serialized}
            teamStats={viewComputed.teamStats}
            playerStats={viewComputed.playerStats}
          />
        )}

        {activeTab === "audit" && (
          <section className="rounded-2xl border border-[#243047] bg-[#111827] p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-black text-white">
              Registro Cronológico de Auditoría (Inmutable)
            </h2>
            {role === "SPECTATOR" ? (
              <p className="text-sm text-slate-400">
                La consulta de auditoría está reservada para Organizadores y Árbitros.
              </p>
            ) : viewComputed.auditLog.length === 0 ? (
              <p className="text-sm text-slate-400">
                Aún no hay entradas registradas para este torneo.
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {viewComputed.auditLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-[#1e293b] bg-[#0b101b] px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-emerald-300">
                        [{entry.entityType}] {entry.action}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-300">
                      Responsable: <strong className="text-white">{entry.actor}</strong> (
                      {entry.role}) — {entry.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      {selectedMatchId && (
        <MatchControlPanel
          tournament={serialized}
          matchId={selectedMatchId}
          role={role}
          onClose={() => setSelectedMatchId(null)}
          onExecute={(fn) => runAction(fn, "Operación sobre encuentro aplicada.")}
          services={{
            startMatch: (mId) =>
              container.matchExecutionService.startMatch(serialized.id, mId, actor, role),
            halftimeMatch: (mId) =>
              container.matchExecutionService.setHalftime(serialized.id, mId, actor, role),
            resumeMatch: (mId) =>
              container.matchExecutionService.resumeMatch(serialized.id, mId, actor, role),
            suspendMatch: (mId, reason) =>
              container.matchExecutionService.suspendMatch(
                serialized.id,
                mId,
                reason,
                actor,
                role
              ),
            recoverMatch: (mId) =>
              container.matchExecutionService.recoverMatch(serialized.id, mId, actor, role),
            updateScore: (mId, home, away, periods: MatchPeriod[]) =>
              container.matchExecutionService.updateScore(
                serialized.id,
                mId,
                { home, away, periods: periods.length > 0 ? periods : undefined },
                actor,
                role
              ),
            finishMatch: (mId, home, away, periods: MatchPeriod[]) =>
              container.matchExecutionService.finishMatch(
                serialized.id,
                mId,
                actor,
                role,
                { home, away, periods: periods.length > 0 ? periods : undefined }
              ),
            correctScore: (mId, home, away, periods: MatchPeriod[], reason) =>
              container.matchExecutionService.correctOfficialScore(
                serialized.id,
                mId,
                { home, away, periods: periods.length > 0 ? periods : undefined },
                reason,
                actor,
                role
              ),
            registerEvent: ({
              matchId: mId,
              participantId,
              playerId,
              eventType,
              minuteOrPeriod,
              value,
            }: {
              matchId: string;
              participantId: string;
              playerId?: string;
              eventType: MatchEventType;
              minuteOrPeriod: number;
              value: number;
            }) =>
              container.matchExecutionService.registerEvent(
                {
                  tournamentId: serialized.id,
                  matchId: mId,
                  participantId,
                  playerId,
                  type: eventType,
                  minuteOrPeriod,
                  value,
                },
                actor,
                role
              ),
          }}
        />
      )}
    </div>
  );
}

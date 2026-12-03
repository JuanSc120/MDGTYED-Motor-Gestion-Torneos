"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  Crown,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileJson,
  FileSpreadsheet,
  FileText,
  Lock,
  Medal,
  Pause,
  Play,
  Plus,
  Printer,
  ShieldAlert,
  Sparkles,
  Swords,
  Table2,
  Trash2,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  EffectiveTournamentRole,
  TournamentPermissions,
} from "@/infrastructure/auth/permissions";
import type { TournamentStaffDTO } from "@/infrastructure/repositories/PrismaTournamentRepository";
import type {
  AuditLogEntry,
} from "@/infrastructure/repositories/InMemoryAuditRepository";
import { AuditLogService } from "@/application/services/AuditLogService";
import { RulesService } from "@/application/services/RulesService";
import { StandingsEngine } from "@/application/services/StandingsEngine";
import { CrestStyle } from "@/domain/entities/Participant";
import {
  DISCIPLINE_CATALOG,
  MatchEventType,
  MatchPeriod,
  SERIES_FORMAT_LABELS,
  ScoringStrategyKey,
  TOURNAMENT_FORMAT_LABELS,
  TieBreakStrategyKey,
  UserRole,
} from "@/domain/entities/types";
import type {
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";
import type { StandingEntry } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import { InMemoryAuditRepository } from "@/infrastructure/repositories/InMemoryAuditRepository";
import {
  InMemoryTournamentRepository,
  SerializedTournament,
} from "@/infrastructure/repositories/InMemoryTournamentRepository";
import {
  DISCIPLINE_ACCENT_HEX,
  DisciplineLogo,
  TournamentEmblem,
} from "@/components/BrandLogos";
import { DisciplineBackdrop } from "@/components/DisciplineBackdrop";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { TeamCrest } from "@/components/TeamCrest";
import { BracketView } from "@/app/components/BracketView";
import { MatchControlPanel } from "@/app/components/MatchControlPanel";
import { Navbar } from "@/app/components/Navbar";
import { StandingsTable } from "@/app/components/StandingsTable";
import { StatisticsPanel } from "@/app/components/StatisticsPanel";
import { STATUS_BADGES } from "@/app/components/types";
import { useAuthSession } from "@/app/components/useMdgtyedStore";

type DetailTab = "bracket" | "standings" | "stats" | "rosters" | "staff" | "audit";

interface PodiumSpot {
  rank: 1 | 2 | 3;
  participant: SerializedTournament["participants"][number];
  summary: string;
}

function resolvePodium(
  tournament: SerializedTournament,
  standings: StandingEntry[]
): PodiumSpot[] {
  const byId = new Map(tournament.participants.map((p) => [p.id, p]));
  const spots: PodiumSpot[] = [];

  if (
    tournament.format === "SINGLE_ELIMINATION" ||
    tournament.format === "DOUBLE_ELIMINATION" ||
    tournament.format === "GROUPS_PLAYOFFS"
  ) {
    const koMatches = tournament.matches.filter((m) => m.isKnockoutMatch && !m.isBye);
    const grandFinal =
      koMatches.find((m) => m.bracketSide === "GRAND_FINAL") ??
      [...koMatches].sort((a, b) => b.round - a.round)[0];

    if (grandFinal && grandFinal.state === "FINISHED") {
      const champId =
        grandFinal.score.home > grandFinal.score.away
          ? grandFinal.homeParticipantId
          : grandFinal.awayParticipantId;
      const runnerId =
        grandFinal.score.home > grandFinal.score.away
          ? grandFinal.awayParticipantId
          : grandFinal.homeParticipantId;

      if (champId && byId.get(champId)) {
        spots.push({
          rank: 1,
          participant: byId.get(champId)!,
          summary: `Campeón (${grandFinal.score.home}-${grandFinal.score.away} en Final)`,
        });
      }
      if (runnerId && byId.get(runnerId)) {
        spots.push({
          rank: 2,
          participant: byId.get(runnerId)!,
          summary: "Subcampeón",
        });
      }
    }
  }

  for (const row of standings) {
    if (spots.length >= 3) break;
    if (spots.some((s) => s.participant.id === row.participantId)) continue;
    const p = byId.get(row.participantId);
    if (!p) continue;
    spots.push({
      rank: (spots.length + 1) as 1 | 2 | 3,
      participant: p,
      summary: `${row.points} pts · ${row.won}G-${row.lost}P`,
    });
  }

  return spots.slice(0, 3);
}

function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

interface TournamentDetailPayload {
  tournament: SerializedTournament;
  standings: StandingEntry[];
  teamStats: TeamStatistics[];
  playerStats: PlayerStatistics[];
  auditLog: AuditLogEntry[];
  ownerId?: string;
  isOwner?: boolean;
  effectiveRole?: EffectiveTournamentRole;
  permissions?: TournamentPermissions;
  staff?: TournamentStaffDTO[];
}

export default function TournamentDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const tournamentId = params?.id ?? "";

  const { role: sessionUiRole, user, ready: authReady } = useAuthSession();

  const [loading, setLoading] = useState(true);
  const [restricted, setRestricted] = useState(false);
  const [detail, setDetail] = useState<TournamentDetailPayload | null>(null);
  const [revision, setRevision] = useState(0);

  const [activeTab, setActiveTab] = useState<DetailTab>("bracket");
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>("ALL");
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Gestión de Staff / Planilleros
  const [staffEmail, setStaffEmail] = useState("");
  const [staffSubmitting, setStaffSubmitting] = useState(false);

  // Confirmación de eliminación
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingTournament, setDeletingTournament] = useState(false);

  // Inscripción rápida en encabezado
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamTag, setNewTeamTag] = useState("");
  const [newTeamColor, setNewTeamColor] = useState("#10B981");
  const [newTeamPlayers, setNewTeamPlayers] = useState("");

  // Gestión de Rosters
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [editingPlayerId, setEditingPlayerId] = useState<string | undefined>(undefined);
  const [playerName, setPlayerName] = useState("");
  const [playerIgn, setPlayerIgn] = useState("");
  const [playerNumber, setPlayerNumber] = useState("");
  const [playerPosition, setPlayerPosition] = useState("");

  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const confettiFiredRef = useRef<string | null>(null);

  const serialized = detail?.tournament ?? null;
  const effectiveRole: EffectiveTournamentRole = detail?.effectiveRole ?? "SPECTATOR";
  const canManage = detail?.permissions?.canManageTournament ?? false;
  const canOperate = detail?.permissions?.canOperateMatches ?? false;
  const role: UserRole = canManage ? "ORGANIZER" : canOperate ? "REFEREE" : "SPECTATOR";
  const staffList = detail?.staff ?? [];

  useEffect(() => {
    if (!tournamentId || !authReady) return;
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      try {
        const qs =
          selectedGroup && selectedGroup !== "ALL"
            ? `?groupName=${encodeURIComponent(selectedGroup)}`
            : "";
        const res = await fetch(`/api/tournaments/${encodeURIComponent(tournamentId)}${qs}`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (res.status === 403) {
          if (active) {
            setRestricted(true);
            setDetail(null);
          }
          return;
        }
        if (res.status === 404 || !res.ok) {
          if (active) {
            setRestricted(false);
            setDetail(null);
          }
          return;
        }
        const data = (await res.json()) as TournamentDetailPayload;
        if (active) {
          setRestricted(false);
          setDetail(data);
        }
      } catch {
        if (active) {
          setDetail(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDetail();
    return () => {
      active = false;
    };
  }, [tournamentId, authReady, user?.id, selectedGroup, revision]);

  useEffect(() => {
    if (!canOperate && activeTab === "audit") {
      setActiveTab("bracket");
    }
    if (!canManage && activeTab === "staff") {
      setActiveTab("bracket");
    }
  }, [canOperate, canManage, activeTab]);

  useEffect(() => {
    if (serialized && serialized.participants.length > 0 && !selectedTeamId) {
      setSelectedTeamId(serialized.participants[0]!.id);
    }
  }, [serialized, selectedTeamId]);

  useEffect(() => {
    if (
      serialized?.state === "FINALIZED" &&
      confettiFiredRef.current !== serialized.id
    ) {
      confettiFiredRef.current = serialized.id;
      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore in headless test environments
      }
    }
  }, [serialized?.id, serialized?.state]);

  const runApiAction = async (
    action: string,
    payload: Record<string, unknown> = {},
    successText?: string
  ): Promise<boolean> => {
    if (!serialized) return false;
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/tournaments/${encodeURIComponent(serialized.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action,
          expectedVersion: serialized.version,
          groupName: selectedGroup,
          ...payload,
        }),
      });
      const data = (await res.json()) as Partial<TournamentDetailPayload> & {
        error?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error ?? "Operación rechazada por el servidor.");
        if (res.status === 409) {
          setRevision((r) => r + 1);
        }
        return false;
      }
      if (data.tournament) {
        setDetail(data as TournamentDetailPayload);
      } else {
        setRevision((r) => r + 1);
      }
      if (successText) {
        setStatusMessage(successText);
      }
      return true;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Error de red al operar el torneo."
      );
      return false;
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialized) return;
    const email = staffEmail.trim().toLowerCase();
    if (!email) return;

    setErrorMessage("");
    setStatusMessage("");
    setStaffSubmitting(true);
    try {
      const res = await fetch(`/api/tournaments/${encodeURIComponent(serialized.id)}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        error?: string;
        staff?: TournamentStaffDTO[];
      };
      if (!res.ok) {
        setErrorMessage(data.error ?? "No se pudo invitar al planillero.");
        return;
      }
      setStaffEmail("");
      setDetail((prev) => (prev ? { ...prev, staff: data.staff ?? prev.staff } : prev));
      setStatusMessage(`Planillero ${email} autorizado en este torneo.`);
      setRevision((r) => r + 1);
    } catch {
      setErrorMessage("Error de red al asignar planillero.");
    } finally {
      setStaffSubmitting(false);
    }
  };

  const handleRevokeStaff = async (targetUserId: string, targetEmail: string) => {
    if (!serialized) return;
    setErrorMessage("");
    setStatusMessage("");
    try {
      const res = await fetch(
        `/api/tournaments/${encodeURIComponent(serialized.id)}/staff/${encodeURIComponent(targetUserId)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = (await res.json()) as {
        error?: string;
        staff?: TournamentStaffDTO[];
      };
      if (!res.ok) {
        setErrorMessage(data.error ?? "No se pudo revocar al planillero.");
        return;
      }
      setDetail((prev) => (prev ? { ...prev, staff: data.staff ?? prev.staff } : prev));
      setStatusMessage(`Acceso de planillero revocado para ${targetEmail}.`);
      setRevision((r) => r + 1);
    } catch {
      setErrorMessage("Error de red al revocar planillero.");
    }
  };

  const handleDeleteTournament = async () => {
    if (!serialized) return;
    setDeletingTournament(true);
    setErrorMessage("");
    try {
      const res = await fetch(`/api/tournaments/${encodeURIComponent(serialized.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error ?? "No se pudo eliminar el torneo.");
        setDeletingTournament(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Error de red al eliminar el torneo.");
      setDeletingTournament(false);
    }
  };

  const viewComputed = useMemo(
    () => ({
      restricted,
      standings: detail?.standings ?? [],
      teamStats: detail?.teamStats ?? [],
      playerStats: detail?.playerStats ?? [],
      auditLog: detail?.auditLog ?? [],
    }),
    [restricted, detail]
  );

  if (loading && !detail && !restricted) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
        <Navbar role={sessionUiRole} />
        <main className="mx-auto max-w-7xl px-4 py-8">
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </main>
      </div>
    );
  }

  if (viewComputed.restricted) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
        <Navbar role={sessionUiRole} />
        <main className="mx-auto max-w-4xl space-y-4 px-4 py-12">
          <div className="badge-match-live rounded-2xl border p-8 text-center">
            <Lock className="mx-auto h-10 w-10" />
            <h1 className="mt-3 font-display text-xl font-black">
              Torneo Privado — Acceso Restringido
            </h1>
            <p className="mt-1 text-sm opacity-90">
              Este torneo aún no ha sido publicado para espectadores. Inicia sesión como
              Organizador o solicita habilitar su publicación.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver al Dashboard
              </Link>
              <Link
                href={`/login?redirect=/torneos/${tournamentId}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white"
              >
                Iniciar Sesión
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!serialized) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
        <Navbar role={role} />
        <main className="mx-auto max-w-4xl space-y-4 px-4 py-12 text-center">
          <h1 className="font-display text-2xl font-black text-[var(--text-primary)]">Torneo no encontrado</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            No existe un torneo registrado con el identificador <code>{tournamentId}</code>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al Dashboard
          </Link>
        </main>
      </div>
    );
  }

  const meta = DISCIPLINE_CATALOG[serialized.disciplineId];
  const accent = DISCIPLINE_ACCENT_HEX[serialized.disciplineId];
  const statusBadge = STATUS_BADGES[serialized.state];

  const nonByeMatches = serialized.matches.filter((m) => !m.isBye);
  const finishedCount = nonByeMatches.filter((m) => m.state === "FINISHED").length;
  const pendingMatchesCount = nonByeMatches.length - finishedCount;
  const progressPct =
    nonByeMatches.length > 0
      ? Math.round((finishedCount / nonByeMatches.length) * 100)
      : serialized.state === "FINALIZED"
        ? 100
        : 0;

  const availableGroups = Array.from(
    new Set(
      serialized.matches.map((m) => m.groupName).filter((g): g is string => Boolean(g))
    )
  ).sort();

  const podium =
    serialized.state === "FINALIZED"
      ? resolvePodium(serialized, viewComputed.standings)
      : [];

  const stateExplanation = (() => {
    switch (serialized.state) {
      case "DRAFT":
        return "Torneo en Borrador: abre inscripciones antes de registrar equipos o generar el fixture.";
      case "REGISTRATION_OPEN":
        if (!serialized.registrationClosed) {
          return serialized.participants.length < serialized.capacity.min
            ? `Inscripciones abiertas: necesitas al menos ${serialized.capacity.min} participantes para cerrar inscripciones (actual: ${serialized.participants.length}).`
            : "Inscripciones abiertas: cupo mínimo cumplido. Ya puedes cerrar inscripciones y generar el fixture.";
        }
        return serialized.matches.length === 0
          ? "Inscripciones cerradas: genera el fixture para habilitar el inicio del torneo."
          : "Fixture listo: inicia el torneo para habilitar la operación en vivo de los partidos.";
      case "IN_PROGRESS":
        return pendingMatchesCount > 0
          ? `Torneo En Curso: quedan ${pendingMatchesCount} encuentro(s) por finalizar antes de cerrar oficialmente el torneo.`
          : "Todos los encuentros han finalizado: ya puedes Finalizar Torneo.";
      case "PAUSED":
        return "Torneo Pausado: iniciar partidos, editar marcadores o registrar eventos está bloqueado hasta reanudar.";
      case "FINALIZED":
        return "Torneo Finalizado: estado terminal inmutable. Resultados y auditoría sellados.";
    }
  })();

  const handleRegisterParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const pId = `prt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const playerNames = newTeamPlayers
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const crestChoices: CrestStyle[] = ["shield", "hexagon", "wing", "crest"];
    const tagValue =
      newTeamTag.trim().toUpperCase() ||
      newTeamName
        .trim()
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 4);

    const ok = await runApiAction(
      "REGISTER_PARTICIPANT",
      {
        participantId: pId,
        participantName: newTeamName.trim(),
        shortName: tagValue,
        tag: tagValue,
        primaryColor: newTeamColor,
        secondaryColor: "#0F172A",
        crestStyle: crestChoices[serialized.participants.length % crestChoices.length],
        players: playerNames,
      },
      `Participante "${newTeamName.trim()}" inscrito.`
    );
    if (ok) {
      setNewTeamName("");
      setNewTeamTag("");
      setNewTeamPlayers("");
    }
  };

  const handleSaveRosterPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !playerName.trim()) return;
    const ok = await runApiAction(
      "ADD_OR_UPDATE_PLAYER",
      {
        participantId: selectedTeamId,
        player: {
          id: editingPlayerId,
          name: playerName.trim(),
          ign: playerIgn.trim() || undefined,
          number: playerNumber ? Number(playerNumber) : undefined,
          position: playerPosition.trim() || undefined,
        },
      },
      editingPlayerId ? "Jugador actualizado en el roster." : "Jugador agregado al roster."
    );
    if (ok) {
      setEditingPlayerId(undefined);
      setPlayerName("");
      setPlayerIgn("");
      setPlayerNumber("");
      setPlayerPosition("");
    }
  };

  const handleExportCsv = () => {
    const header = [
      "Pos",
      "Equipo",
      "TAG",
      "PJ",
      "PG",
      "PE",
      "PP",
      "GF/Mapas+",
      "GC/Mapas-",
      "DIF",
      "PTS",
    ].join(",");
    const rows = viewComputed.standings.map((row) => {
      const team = serialized.participants.find((p) => p.id === row.participantId);
      const gf = meta.category === "ESPORTS" || serialized.disciplineId === "VOLLEYBALL_SETS" ? row.mapsWon : row.goalsFor;
      const ga = meta.category === "ESPORTS" || serialized.disciplineId === "VOLLEYBALL_SETS" ? row.mapsLost : row.goalsAgainst;
      const dif = meta.category === "ESPORTS" || serialized.disciplineId === "VOLLEYBALL_SETS" ? row.mapDifferential : row.goalDifference;
      return [
        row.position,
        `"${row.participantName.replace(/"/g, '""')}"`,
        team?.tag ?? team?.shortName ?? "",
        row.played,
        row.won,
        row.drawn,
        row.lost,
        gf,
        ga,
        dif,
        row.points,
      ].join(",");
    });
    downloadFile(
      `posiciones-${serialized.id}.csv`,
      `\uFEFF${[header, ...rows].join("\n")}`,
      "text/csv;charset=utf-8;"
    );
    setShowExportMenu(false);
    setStatusMessage("Tabla de posiciones exportada en formato CSV.");
  };

  const handleExportJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      tournament: serialized,
      standings: viewComputed.standings,
      auditLog: role === "SPECTATOR" ? [] : viewComputed.auditLog,
    };
    downloadFile(
      `respaldo-${serialized.id}.json`,
      JSON.stringify(backup, null, 2),
      "application/json"
    );
    setShowExportMenu(false);
    setStatusMessage("Respaldo completo del torneo descargado en JSON.");
  };

  const handlePrintPdf = () => {
    setShowExportMenu(false);
    window.print();
  };

  const selectedRosterTeam =
    serialized.participants.find((p) => p.id === selectedTeamId) ??
    serialized.participants[0];

  const lifecycleStages = [
    { key: "DRAFT", label: "Borrador", reached: true },
    {
      key: "REGISTRATION_OPEN",
      label: "Inscripciones",
      reached: serialized.state !== "DRAFT",
    },
    {
      key: "IN_PROGRESS",
      label: "En Curso",
      reached:
        serialized.state === "IN_PROGRESS" ||
        serialized.state === "PAUSED" ||
        serialized.state === "FINALIZED",
    },
    {
      key: "FINALIZED",
      label: "Finalizado",
      reached: serialized.state === "FINALIZED",
    },
  ];

  const visibleTabs = [
    { id: "bracket" as const, label: "Bracket / Encuentros", icon: Swords },
    { id: "standings" as const, label: "Tabla de Posiciones", icon: Table2 },
    { id: "stats" as const, label: "Estadísticas", icon: BarChart3 },
    { id: "rosters" as const, label: "Equipos y Rosters", icon: Users },
    ...(canManage
      ? [{ id: "staff" as const, label: `Planilleros (${staffList.length})`, icon: ShieldAlert }]
      : []),
    ...(canOperate
      ? [{ id: "audit" as const, label: "Auditoría", icon: FileText }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar role={sessionUiRole} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Dashboard
          </Link>

          {/* Exportar Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              aria-expanded={showExportMenu}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] shadow-[var(--shadow-card)] hover:border-[var(--border-strong)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
              Exportar
            </button>

            {showExportMenu && (
              <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[var(--accent-live)]" />
                  Tabla de Posiciones (CSV)
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <FileJson className="h-4 w-4 text-[var(--accent-esports)]" />
                  Respaldo del Torneo (JSON)
                </button>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <Printer className="h-4 w-4 text-amber-500" />
                  Vista Imprimible / PDF
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RBAC Informational Banners */}
        {effectiveRole === "SPECTATOR" && (
          <div className="badge-open no-print flex items-center gap-3 rounded-xl border px-4 py-3 text-xs">
            <Eye className="h-4 w-4 shrink-0" />
            <span>
              <strong>Modo Espectador (Solo Lectura):</strong> puedes consultar brackets,
              posiciones, estadísticas, rosters y exportar tablas oficiales. La edición pertenece
              al creador de este torneo.
            </span>
          </div>
        )}
        {effectiveRole === "SCOREKEEPER" && (
          <div className="badge-paused no-print flex items-center gap-3 rounded-xl border px-4 py-3 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              <strong>Planillero autorizado en este torneo:</strong> puedes iniciar encuentros,
              actualizar marcadores y registrar eventos en vivo. La configuración de llaves,
              reglas y staff pertenece al propietario del torneo.
            </span>
          </div>
        )}
        {(effectiveRole === "OWNER" || effectiveRole === "ADMIN") && (
          <div className="badge-live no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {effectiveRole === "OWNER"
                  ? "Eres el Propietario (OWNER) de este torneo: tienes control total sobre llaves, reglas, participantes y planilleros."
                  : "Supervisión de Administrador Global (ADMIN): control total sobre este torneo."}
              </span>
            </div>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar Torneo
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-bold text-rose-400">¿Confirmar eliminación?</span>
                <button
                  type="button"
                  disabled={deletingTournament}
                  onClick={() => void handleDeleteTournament()}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                >
                  {deletingTournament ? "Eliminando..." : "Sí, eliminar"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tournament Broadcast Hero Banner with Real Action Photography */}
        <section className="print-surface overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          {/* Panoramic Action Hero Image Header */}
          <div className="relative overflow-hidden border-b border-[var(--border-subtle)] px-5 py-7 sm:px-7 sm:py-9">
            <DisciplineBackdrop
              disciplineId={serialized.disciplineId}
              priority
              overlayClassName="bg-gradient-to-t from-black/92 via-black/65 to-black/35"
            />
            <div
              className="absolute inset-x-0 top-0 z-10 h-1"
              style={{ backgroundColor: accent }}
            />

            <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div className="flex items-start gap-4">
                <div className="relative shrink-0">
                  <TournamentEmblem
                    disciplineId={serialized.disciplineId}
                    tournamentId={serialized.id}
                    size={64}
                  />
                  <div className="absolute -bottom-1.5 -right-1.5 rounded-lg border border-white/20 bg-[#0B0E14] p-0.5 shadow-lg">
                    <DisciplineLogo disciplineId={serialized.disciplineId} size={26} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-xs font-black uppercase tracking-wider text-white backdrop-blur-xs">
                      {meta.name}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${
                        serialized.state === "IN_PROGRESS"
                          ? "border-emerald-400/50 bg-emerald-950/85 text-emerald-200"
                          : "border-white/25 bg-black/75 text-white"
                      }`}
                    >
                      {statusBadge.label}
                    </span>
                    <PatternBadge pattern="State" />
                    <span className="rounded border border-white/20 bg-black/65 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-200 tabular-nums">
                      v{serialized.version}
                    </span>
                  </div>

                  <h1 className="font-display text-2xl font-black text-white drop-shadow-sm sm:text-4xl">
                    {serialized.name}
                  </h1>
                  <p className="text-xs text-slate-200 tabular-nums">
                    Org: <strong className="text-white">{serialized.organizer}</strong> ·{" "}
                    {TOURNAMENT_FORMAT_LABELS[serialized.format]} ·{" "}
                    {SERIES_FORMAT_LABELS[serialized.seriesFormat]} ·{" "}
                    {serialized.participants.length}/{serialized.capacity.max} inscritos
                    {serialized.disciplineConfig?.mapPool &&
                      serialized.disciplineConfig.mapPool.length > 0 &&
                      ` · Map Pool: ${serialized.disciplineConfig.mapPool.join(", ")}`}
                  </p>
                </div>
              </div>

              {role === "ORGANIZER" && (
                <div className="no-print flex flex-wrap gap-2">
                  {serialized.state === "DRAFT" && (
                    <button
                      type="button"
                      onClick={() =>
                        void runApiAction("OPEN_REGISTRATION", {}, "Inscripciones abiertas.")
                      }
                      className="min-h-10 rounded-xl bg-[#FF6B2C] px-4 text-xs font-extrabold text-white shadow-lg hover:bg-[#EA580C]"
                    >
                      Abrir Inscripciones
                    </button>
                  )}

                  {serialized.state === "REGISTRATION_OPEN" && !serialized.registrationClosed && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void runApiAction(
                            "CLOSE_AND_GENERATE_FIXTURE",
                            {},
                            "Inscripciones cerradas y fixture generado."
                          )
                        }
                        className="min-h-10 rounded-xl bg-[#FF6B2C] px-4 text-xs font-extrabold text-white shadow-lg hover:bg-[#EA580C]"
                      >
                        Cerrar Inscripciones y Generar Fixture
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runApiAction("CLOSE_REGISTRATION", {}, "Inscripciones cerradas.")
                        }
                        className="min-h-10 rounded-xl border border-white/25 bg-black/65 px-3.5 text-xs font-bold text-white backdrop-blur-xs"
                      >
                        Solo Cerrar
                      </button>
                    </>
                  )}

                  {serialized.state === "REGISTRATION_OPEN" && serialized.registrationClosed && (
                    <>
                      {serialized.matches.length === 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            void runApiAction(
                              "REOPEN_REGISTRATION",
                              {},
                              "Inscripciones reabiertas."
                            )
                          }
                          className="min-h-10 rounded-xl border border-white/25 bg-black/65 px-3.5 text-xs font-bold text-white backdrop-blur-xs"
                        >
                          Reabrir Inscripciones
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void runApiAction(
                            "GENERATE_FIXTURE",
                            {},
                            "Fixture generado correctamente."
                          )
                        }
                        className="min-h-10 rounded-xl bg-[#0284C7] px-4 text-xs font-extrabold text-white shadow-lg"
                      >
                        {serialized.matches.length > 0 ? "Regenerar Fixture" : "Generar Fixture"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runApiAction(
                            "START_TOURNAMENT",
                            {},
                            "Torneo iniciado oficialmente."
                          )
                        }
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#059669] px-4 text-xs font-extrabold text-white shadow-lg"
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
                          void runApiAction(
                            "PAUSE_TOURNAMENT",
                            { reason: "Pausa operativa desde panel" },
                            "Torneo pausado."
                          )
                        }
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-[#0B0E14]"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        Pausar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runApiAction(
                            "FINALIZE_TOURNAMENT",
                            {},
                            "Torneo finalizado y sellado oficialmente."
                          )
                        }
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 text-xs font-extrabold text-white shadow-lg hover:bg-[#EA580C]"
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
                        void runApiAction("RESUME_TOURNAMENT", {}, "Torneo reanudado.")
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#059669] px-4 text-xs font-extrabold text-white shadow-lg"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Reanudar
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void runApiAction(
                        "TOGGLE_PUBLISH",
                        { isPublished: !serialized.isPublished },
                        serialized.isPublished ? "Torneo ocultado del portal." : "Torneo publicado."
                      )
                    }
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/25 bg-black/65 px-3.5 text-xs font-bold text-white backdrop-blur-xs"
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
          </div>

          <div className="p-5 sm:p-6">
            {/* Tournament Progress Bar & Lifecycle Stepper */}
            <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
              <div className="flex flex-wrap items-center gap-2 lg:col-span-6">
                {lifecycleStages.map((st, idx) => (
                  <React.Fragment key={st.key}>
                    <span
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                        st.reached
                          ? "badge-live"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                      }`}
                    >
                      {st.label}
                    </span>
                    {idx < lifecycleStages.length - 1 && (
                      <span className="text-xs text-[var(--text-muted)]">/</span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="space-y-1.5 lg:col-span-6">
                <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)] tabular-nums">
                  <span>Progreso de Encuentros</span>
                  <span className="font-mono text-[var(--text-primary)]">
                    {finishedCount}/{nonByeMatches.length} finalizados ({progressPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%`, backgroundColor: accent }}
                  />
                </div>
              </div>
            </div>

            <div className="no-print mt-4 flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-esports)]" />
              <span>{stateExplanation}</span>
            </div>

            {/* Quick Participant Registration (ORGANIZER + REGISTRATION_OPEN) */}
            {role === "ORGANIZER" &&
              serialized.state === "REGISTRATION_OPEN" &&
              !serialized.registrationClosed && (
                <div className="no-print mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
                      <Users className="h-4 w-4 text-[var(--accent-live)]" />
                      Inscripción de Participantes ({serialized.participants.length}/
                      {serialized.capacity.max})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void runApiAction(
                          "SEED_DEMO_PARTICIPANTS",
                          {},
                          "Participantes de prueba generados."
                        )
                      }
                      className="badge-open inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold"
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
                      className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] sm:col-span-3"
                    />
                    <input
                      type="text"
                      maxLength={4}
                      value={newTeamTag}
                      onChange={(e) => setNewTeamTag(e.target.value.toUpperCase())}
                      placeholder="SIGLA"
                      className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-xs font-bold uppercase text-[var(--text-primary)] sm:col-span-2"
                    />
                    <input
                      type="color"
                      aria-label="Color primario del escudo"
                      value={newTeamColor}
                      onChange={(e) => setNewTeamColor(e.target.value)}
                      className="min-h-10 w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 sm:col-span-1"
                    />
                    <input
                      type="text"
                      value={newTeamPlayers}
                      onChange={(e) => setNewTeamPlayers(e.target.value)}
                      placeholder="Jugadores separados por coma (opcional)"
                      className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] sm:col-span-4"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg bg-[#FF6B2C] px-3 text-xs font-extrabold text-white hover:bg-[#EA580C] sm:col-span-2"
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
                          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          <TeamCrest
                            tag={p.tag ?? p.shortName}
                            primaryColor={p.primaryColor}
                            secondaryColor={p.secondaryColor}
                            crestStyle={p.crestStyle}
                            crestIcon={p.crestIcon}
                            customLogoUrl={p.customLogoUrl}
                            size={22}
                          />
                          {p.name} ({p.players.length})
                          <button
                            type="button"
                            onClick={() =>
                              void runApiAction(
                                "REMOVE_PARTICIPANT",
                                { participantId: p.id },
                                `Participante ${p.name} retirado.`
                              )
                            }
                            aria-label={`Retirar ${p.name}`}
                            className="text-[var(--text-secondary)] hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>
        </section>

        {/* Champion & Podium Card (RF-17) */}
        {serialized.state === "FINALIZED" && podium.length > 0 && (
          <section className="print-surface relative overflow-hidden rounded-2xl border border-amber-500/40 bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 text-amber-500" />
                <h2 className="font-display text-lg font-black uppercase tracking-wide text-amber-500">
                  Podio Oficial del Torneo
                </h2>
              </div>
              <PatternBadge pattern="State" />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {podium.map((spot) => (
                <div
                  key={spot.participant.id}
                  className={`flex items-center gap-4 rounded-xl border p-4 ${
                    spot.rank === 1
                      ? "border-amber-500/50 bg-amber-500/10"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                  }`}
                >
                  <TeamCrest
                    tag={spot.participant.tag ?? spot.participant.shortName}
                    primaryColor={spot.participant.primaryColor}
                    secondaryColor={spot.participant.secondaryColor}
                    crestStyle={spot.participant.crestStyle}
                    crestIcon={spot.participant.crestIcon}
                    customLogoUrl={spot.participant.customLogoUrl}
                    size={spot.rank === 1 ? 56 : 44}
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                      {spot.rank === 1 ? (
                        <Crown className="h-4 w-4 text-amber-500" />
                      ) : spot.rank === 2 ? (
                        <Medal className="h-4 w-4 text-[var(--text-secondary)]" />
                      ) : (
                        <Award className="h-4 w-4 text-amber-600" />
                      )}
                      <span
                        className={
                          spot.rank === 1
                            ? "text-amber-500"
                            : spot.rank === 2
                              ? "text-[var(--text-primary)]"
                              : "text-amber-600"
                        }
                      >
                        {spot.rank}° Lugar
                      </span>
                    </div>
                    <p className="mt-0.5 font-display text-base font-black text-[var(--text-primary)]">
                      {spot.participant.name}
                    </p>
                    <p className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">{spot.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="badge-match-live no-print rounded-xl border px-4 py-3 text-xs font-semibold"
          >
            {errorMessage}
          </div>
        )}
        {statusMessage && (
          <div
            role="status"
            className="badge-live no-print rounded-xl border px-4 py-3 text-xs font-semibold"
          >
            {statusMessage}
          </div>
        )}

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Secciones del torneo"
          className="no-print flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-card)]"
        >
          {visibleTabs.map((tab) => {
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
                    ? "bg-[#FF6B2C] text-white"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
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
              void runApiAction("GENERATE_SWISS_ROUND", {}, "Nueva ronda suiza generada.")
            }
          />
        )}

        {activeTab === "standings" && (
          <div className="space-y-4">
            {serialized.format === "GROUPS_PLAYOFFS" && availableGroups.length > 0 && (
              <div className="no-print flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedGroup("ALL")}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    selectedGroup === "ALL"
                      ? "badge-open"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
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
                        ? "badge-open"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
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
                  const memRepo = new InMemoryTournamentRepository();
                  memRepo.save(InMemoryTournamentRepository.deserialize(serialized));
                  const rulesSvc = new RulesService(
                    memRepo,
                    new StandingsEngine(),
                    new AuditLogService(new InMemoryAuditRepository())
                  );
                  return rulesSvc.previewRuleChange(serialized.id, {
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
                void runApiAction(
                  "APPLY_RULES",
                  { scoringStrategyKey: scoringKey, tieBreakOrder, reason },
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

        {activeTab === "rosters" && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] lg:col-span-4">
              <h2 className="font-display text-sm font-black uppercase tracking-wider text-[var(--text-secondary)]">
                Equipos Inscritos ({serialized.participants.length})
              </h2>
              {serialized.participants.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">Sin equipos inscritos.</p>
              ) : (
                <div className="space-y-2">
                  {serialized.participants.map((team) => {
                    const active = selectedRosterTeam?.id === team.id;
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => {
                          setSelectedTeamId(team.id);
                          setEditingPlayerId(undefined);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                          active
                            ? "border-[var(--accent-esports)] bg-[var(--bg-elevated)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-muted)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <TeamCrest
                            tag={team.tag ?? team.shortName}
                            primaryColor={team.primaryColor}
                            secondaryColor={team.secondaryColor}
                            crestStyle={team.crestStyle}
                            crestIcon={team.crestIcon}
                            customLogoUrl={team.customLogoUrl}
                            size={34}
                          />
                          <div>
                            <p className="text-sm font-bold text-[var(--text-primary)]">{team.name}</p>
                            <p className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                              {team.tag ?? team.shortName} · {team.players.length} jugadores
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-8">
              {selectedRosterTeam ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                    <div className="flex items-center gap-3.5">
                      <TeamCrest
                        tag={selectedRosterTeam.tag ?? selectedRosterTeam.shortName}
                        primaryColor={selectedRosterTeam.primaryColor}
                        secondaryColor={selectedRosterTeam.secondaryColor}
                        crestStyle={selectedRosterTeam.crestStyle}
                        crestIcon={selectedRosterTeam.crestIcon}
                        customLogoUrl={selectedRosterTeam.customLogoUrl}
                        size={52}
                      />
                      <div>
                        <h3 className="font-display text-lg font-black text-[var(--text-primary)]">
                          {selectedRosterTeam.name}
                        </h3>
                        <p className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                          {selectedRosterTeam.tag ?? selectedRosterTeam.shortName} ·{" "}
                          {selectedRosterTeam.players.length} integrantes en plantilla
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {selectedRosterTeam.players.length === 0 ? (
                      <p className="text-xs text-[var(--text-secondary)]">
                        Este equipo aún no tiene jugadores registrados.
                      </p>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {selectedRosterTeam.players.map((pl) => (
                          <div
                            key={pl.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                          >
                            <div>
                              <p className="text-sm font-bold text-[var(--text-primary)]">
                                {pl.number !== undefined ? `#${pl.number} ` : ""}
                                {pl.ign ?? pl.name}
                              </p>
                              <p className="text-[11px] text-[var(--text-secondary)]">
                                {pl.ign && pl.name !== pl.ign ? `${pl.name} · ` : ""}
                                {pl.position ?? "Sin rol asignado"}
                              </p>
                            </div>
                            {role === "ORGANIZER" && serialized.state !== "FINALIZED" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPlayerId(pl.id);
                                  setPlayerName(pl.name);
                                  setPlayerIgn(pl.ign ?? "");
                                  setPlayerNumber(
                                    pl.number !== undefined ? String(pl.number) : ""
                                  );
                                  setPlayerPosition(pl.position ?? "");
                                }}
                                aria-label={`Editar ${pl.name}`}
                                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {role === "ORGANIZER" && serialized.state !== "FINALIZED" && (
                    <form
                      onSubmit={handleSaveRosterPlayer}
                      className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--accent-esports)]">
                          <UserPlus className="h-4 w-4" />
                          {editingPlayerId ? "Editar Jugador" : "Agregar Jugador al Roster"}
                        </span>
                        {editingPlayerId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlayerId(undefined);
                              setPlayerName("");
                              setPlayerIgn("");
                              setPlayerNumber("");
                              setPlayerPosition("");
                            }}
                            className="text-xs text-[var(--text-secondary)] underline"
                          >
                            Cancelar edición
                          </button>
                        )}
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-12">
                        <input
                          type="text"
                          required
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          placeholder="Nombre completo *"
                          className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={playerIgn}
                          onChange={(e) => setPlayerIgn(e.target.value)}
                          placeholder="Nickname / IGN"
                          className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] sm:col-span-3"
                        />
                        <input
                          type="number"
                          min={0}
                          max={99}
                          value={playerNumber}
                          onChange={(e) => setPlayerNumber(e.target.value)}
                          placeholder="Dorsal"
                          className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--text-primary)] tabular-nums sm:col-span-2"
                        />
                        <input
                          type="text"
                          value={playerPosition}
                          onChange={(e) => setPlayerPosition(e.target.value)}
                          placeholder="Rol / Posición"
                          className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] sm:col-span-3"
                        />
                      </div>

                      <button
                        type="submit"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-4 text-xs font-extrabold text-white hover:bg-[#EA580C]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {editingPlayerId ? "Guardar Cambios" : "Agregar al Roster"}
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <p className="text-sm text-[var(--text-secondary)]">
                  Selecciona un equipo para visualizar o gestionar su plantilla.
                </p>
              )}
            </div>
          </section>
        )}

        {activeTab === "staff" && canManage && (
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2 className="font-display text-lg font-black text-[var(--text-primary)]">
                  Planilleros Autorizados (Staff del Torneo)
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Invita por correo electrónico a usuarios registrados en MDGTYED para que operen
                  marcadores, transiciones de partido y eventos en vivo dentro de este torneo.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleInviteStaff}
              className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1">
                <label
                  htmlFor="staff-email-input"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Correo del Planillero (debe tener cuenta en MDGTYED)
                </label>
                <input
                  id="staff-email-input"
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="planillero@correo.com"
                  className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>
              <button
                type="submit"
                disabled={staffSubmitting}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#EA580C] disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {staffSubmitting ? "Asignando..." : "Invitar Planillero"}
              </button>
            </form>

            {staffList.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-secondary)]">
                Aún no has asignado planilleros adicionales a este torneo. Solo tú (y el
                administrador global) pueden operar partidos.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {staffList.map((member) => (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {member.name}
                        </span>
                        <span className="badge-open rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                          SCOREKEEPER
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-[var(--text-secondary)]">
                        {member.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRevokeStaff(member.userId, member.email)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-400 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Revocar acceso
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {activeTab === "audit" && canOperate && (
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="mb-4 font-display text-lg font-black text-[var(--text-primary)]">
              Registro Cronológico de Auditoría (Inmutable)
            </h2>
            {viewComputed.auditLog.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                Aún no hay entradas registradas para este torneo.
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {viewComputed.auditLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-[var(--accent-live)]">
                        [{entry.entityType}] {entry.action}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      Responsable: <strong className="text-[var(--text-primary)]">{entry.actor}</strong> (
                      {entry.role}) — {entry.reason}
                    </p>
                    {(entry.previousValue !== undefined || entry.newValue !== undefined) && (
                      <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                        {entry.previousValue !== undefined
                          ? `Anterior: ${JSON.stringify(entry.previousValue)} `
                          : ""}
                        {entry.newValue !== undefined
                          ? `→ Nuevo: ${JSON.stringify(entry.newValue)}`
                          : ""}
                      </p>
                    )}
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
          onExecute={(fn) => fn()}
          services={{
            startMatch: (mId) =>
              void runApiAction("START_MATCH", { matchId: mId }, "Partido iniciado."),
            halftimeMatch: (mId) =>
              void runApiAction("HALFTIME_MATCH", { matchId: mId }, "Entretiempo / pausa registrada."),
            resumeMatch: (mId) =>
              void runApiAction("RESUME_MATCH", { matchId: mId }, "Partido reanudado."),
            suspendMatch: (mId, reason) =>
              void runApiAction(
                "SUSPEND_MATCH",
                { matchId: mId, reason },
                "Partido suspendido."
              ),
            recoverMatch: (mId) =>
              void runApiAction(
                "RECOVER_MATCH",
                { matchId: mId },
                "Estado previo del partido restaurado."
              ),
            updateScore: (mId, home, away, periods: MatchPeriod[]) =>
              void runApiAction(
                "UPDATE_SCORE",
                {
                  matchId: mId,
                  score: { home, away, periods: periods.length > 0 ? periods : undefined },
                },
                "Marcador provisional guardado."
              ),
            finishMatch: (mId, home, away, periods: MatchPeriod[]) =>
              void runApiAction(
                "FINISH_MATCH",
                {
                  matchId: mId,
                  score: { home, away, periods: periods.length > 0 ? periods : undefined },
                },
                "Partido finalizado y marcador oficializado."
              ),
            correctScore: (mId, home, away, periods: MatchPeriod[], reason) =>
              void runApiAction(
                "CORRECT_SCORE",
                {
                  matchId: mId,
                  score: { home, away, periods: periods.length > 0 ? periods : undefined },
                  reason,
                },
                "Corrección oficial aplicada y auditada."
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
              void runApiAction(
                "REGISTER_EVENT",
                {
                  matchId: mId,
                  participantId,
                  playerId,
                  eventType,
                  minuteOrPeriod,
                  value,
                },
                "Evento deportivo registrado."
              ),
          }}
        />
      )}
    </div>
  );
}

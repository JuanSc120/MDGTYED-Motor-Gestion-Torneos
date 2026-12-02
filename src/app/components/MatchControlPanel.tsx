"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  FileWarning,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import {
  DISCIPLINE_CATALOG,
  EVENT_TYPE_LABELS,
  MatchEventType,
  MatchPeriod,
  UserRole,
} from "@/domain/entities/types";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { DISCIPLINE_ACCENT_HEX } from "@/components/BrandLogos";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { TeamCrest } from "@/components/TeamCrest";
import { MATCH_STATUS_BADGES } from "./types";

interface MatchControlPanelProps {
  tournament: SerializedTournament;
  matchId: string | null;
  role: UserRole;
  onClose: () => void;
  onExecute: (action: () => void) => void;
  services: {
    startMatch: (matchId: string) => void;
    halftimeMatch: (matchId: string) => void;
    resumeMatch: (matchId: string) => void;
    suspendMatch: (matchId: string, reason: string) => void;
    recoverMatch: (matchId: string) => void;
    updateScore: (matchId: string, home: number, away: number, periods: MatchPeriod[]) => void;
    finishMatch: (matchId: string, home: number, away: number, periods: MatchPeriod[]) => void;
    correctScore: (
      matchId: string,
      home: number,
      away: number,
      periods: MatchPeriod[],
      reason: string
    ) => void;
    registerEvent: (params: {
      matchId: string;
      participantId: string;
      playerId?: string;
      eventType: MatchEventType;
      minuteOrPeriod: number;
      value: number;
    }) => void;
  };
}

export function MatchControlPanel({
  tournament,
  matchId,
  role,
  onClose,
  onExecute,
  services,
}: MatchControlPanelProps) {
  const match = tournament.matches.find((m) => m.id === matchId);
  const meta = DISCIPLINE_CATALOG[tournament.disciplineId];
  const accent = DISCIPLINE_ACCENT_HEX[tournament.disciplineId];
  const allowedEvents = meta.allowedEvents;

  const [homeScore, setHomeScore] = useState("0");
  const [awayScore, setAwayScore] = useState("0");
  const [periods, setPeriods] = useState<MatchPeriod[]>([]);
  const [suspendReason, setSuspendReason] = useState("Pausa técnica / climática");
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctionReason, setCorrectionReason] = useState("");

  const [eventParticipantId, setEventParticipantId] = useState("");
  const [eventPlayerId, setEventPlayerId] = useState("");
  const [eventType, setEventType] = useState<MatchEventType>(allowedEvents[0]!);
  const [eventMinute, setEventMinute] = useState("1");
  const [eventValue, setEventValue] = useState("1");

  useEffect(() => {
    if (!match) return;
    setHomeScore(String(match.score.home));
    setAwayScore(String(match.score.away));
    setPeriods(
      match.score.periods
        ? match.score.periods.map((p) => ({ ...p }))
        : match.score.sets
          ? match.score.sets.map((s, idx) => ({
              number: idx + 1,
              label: `${meta.periodLabel} ${idx + 1}`,
              home: s.home,
              away: s.away,
            }))
          : []
    );
    const defaultPartId = match.homeParticipantId ?? "";
    setEventParticipantId(defaultPartId);
    const partObj = tournament.participants.find((p) => p.id === defaultPartId);
    setEventPlayerId(partObj?.players[0]?.id ?? "");
    setEventType(allowedEvents[0]!);
    setShowCorrection(false);
    setCorrectionReason("");
  }, [match, meta.periodLabel, tournament.participants, allowedEvents]);

  if (!match) return null;

  const homeTeam = tournament.participants.find((p) => p.id === match.homeParticipantId);
  const awayTeam = tournament.participants.find((p) => p.id === match.awayParticipantId);
  const getName = (id: string | null) =>
    id ? (tournament.participants.find((p) => p.id === id)?.name ?? id) : "TBD";

  const matchTeams = [homeTeam, awayTeam].filter(
    (x): x is NonNullable<typeof x> => Boolean(x)
  );
  const selectedTeam = matchTeams.find((t) => t.id === eventParticipantId) ?? matchTeams[0];
  const canOperate = (role === "ORGANIZER" || role === "REFEREE") && !match.isBye;
  const canCorrect =
    role === "ORGANIZER" &&
    match.state === "FINISHED" &&
    tournament.state !== "FINALIZED";
  const badge = MATCH_STATUS_BADGES[match.state] ?? MATCH_STATUS_BADGES.SCHEDULED!;

  const mapSuggestions = tournament.disciplineConfig?.mapPool ?? [];

  const addPeriodRow = () => {
    const num = periods.length + 1;
    const suggestedName = mapSuggestions[num - 1] ?? `${meta.periodLabel} ${num}`;
    setPeriods((prev) => [
      ...prev,
      { number: num, label: suggestedName, home: 0, away: 0 },
    ]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Planillero en Vivo"
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/80 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-app)] p-6 text-[var(--text-primary)] shadow-2xl">
        {/* Top Broadcast Scoreboard HUD */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono text-xs font-extrabold uppercase tracking-wider"
                style={{ color: accent }}
              >
                {match.matchLabel ?? `${match.phaseName} · Ronda ${match.round}`}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}>
                {match.state === "LIVE" && (
                  <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#F43F5E]" />
                )}
                {badge.label}
              </span>
              <PatternBadge pattern="Patrón State + Strategy" />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar planillero"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-11 items-center gap-2 text-center">
            <div className="col-span-4 flex flex-col items-center gap-2">
              {homeTeam && (
                <TeamCrest
                  tag={homeTeam.tag ?? homeTeam.shortName}
                  primaryColor={homeTeam.primaryColor}
                  secondaryColor={homeTeam.secondaryColor}
                  crestStyle={homeTeam.crestStyle}
                  crestIcon={homeTeam.crestIcon}
                  customLogoUrl={homeTeam.customLogoUrl}
                  size={54}
                />
              )}
              <span className="font-display text-sm font-black text-[var(--text-primary)]">
                {getName(match.homeParticipantId)}
              </span>
            </div>

            <div className="col-span-3 flex flex-col items-center">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 font-mono text-3xl font-black text-[var(--text-primary)] tabular-nums">
                {match.score.home} : {match.score.away}
              </div>
              <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {match.score.isOfficial ? "Marcador Oficial" : "Marcador Provisional"}
              </span>
            </div>

            <div className="col-span-4 flex flex-col items-center gap-2">
              {awayTeam && (
                <TeamCrest
                  tag={awayTeam.tag ?? awayTeam.shortName}
                  primaryColor={awayTeam.primaryColor}
                  secondaryColor={awayTeam.secondaryColor}
                  crestStyle={awayTeam.crestStyle}
                  crestIcon={awayTeam.crestIcon}
                  customLogoUrl={awayTeam.customLogoUrl}
                  size={54}
                />
              )}
              <span className="font-display text-sm font-black text-[var(--text-primary)]">
                {getName(match.awayParticipantId)}
              </span>
            </div>
          </div>
        </div>

        {role === "SPECTATOR" && (
          <div className="badge-open mt-4 rounded-xl border px-4 py-3 text-xs">
            Modo Espectador: visualización en solo lectura del encuentro, parciales y eventos.
          </div>
        )}

        <div className="mt-5 space-y-5">
          {/* State Controls */}
          {canOperate && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                  Control de Estado del Encuentro
                </h3>
                <PatternBadge pattern="State" />
              </div>

              <div className="flex flex-wrap gap-2">
                {match.state === "SCHEDULED" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onExecute(() => services.startMatch(match.id))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Iniciar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onExecute(() => services.suspendMatch(match.id, suspendReason))
                      }
                      className="badge-match-live inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Suspender
                    </button>
                  </>
                )}

                {match.state === "LIVE" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onExecute(() => services.halftimeMatch(match.id))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-[#0B0E14]"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      {meta.halftimeLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onExecute(() => services.suspendMatch(match.id, suspendReason))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Suspender
                    </button>
                  </>
                )}

                {match.state === "HALFTIME" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onExecute(() => services.resumeMatch(match.id))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Reanudar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onExecute(() => services.suspendMatch(match.id, suspendReason))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      Suspender
                    </button>
                  </>
                )}

                {match.state === "SUSPENDED" && (
                  <button
                    type="button"
                    onClick={() => onExecute(() => services.recoverMatch(match.id))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-esports)] px-3.5 py-2 text-xs font-extrabold text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Recuperar estado previo ({match.previousSuspendedState ?? "PREV"})
                  </button>
                )}

                {match.state === "FINISHED" && role === "REFEREE" && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Partido finalizado. Si detectas un error en el acta oficial, solicita una
                    Corrección Autorizada al Organizador.
                  </p>
                )}
              </div>

              {(match.state === "SCHEDULED" ||
                match.state === "LIVE" ||
                match.state === "HALFTIME") && (
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] text-[var(--text-secondary)]">Motivo suspensión:</span>
                  <input
                    type="text"
                    value={suspendReason}
                    onChange={(e) => setSuspendReason(e.target.value)}
                    className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                  />
                </div>
              )}
              {match.state === "SUSPENDED" && match.suspensionReason && (
                <p className="badge-paused rounded border px-2.5 py-1 text-xs">
                  Motivo registrado: {match.suspensionReason}
                </p>
              )}
            </div>
          )}

          {/* Global Score & Map/Set Breakdown */}
          <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                Marcador Global y Desglose por {meta.periodLabel}
              </h3>
              <PatternBadge pattern="Strategy" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs font-bold text-[var(--text-secondary)]">
                {getName(match.homeParticipantId)}
                <input
                  type="number"
                  min={0}
                  disabled={
                    !canOperate ||
                    (match.state !== "LIVE" && !(canCorrect && showCorrection))
                  }
                  value={homeScore}
                  onChange={(e) => setHomeScore(e.target.value)}
                  className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-lg font-black text-[var(--text-primary)] tabular-nums disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-[var(--text-secondary)]">
                {getName(match.awayParticipantId)}
                <input
                  type="number"
                  min={0}
                  disabled={
                    !canOperate ||
                    (match.state !== "LIVE" && !(canCorrect && showCorrection))
                  }
                  value={awayScore}
                  onChange={(e) => setAwayScore(e.target.value)}
                  className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-lg font-black text-[var(--text-primary)] tabular-nums disabled:opacity-50"
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  Desglose por {meta.periodLabel}s
                </span>
                {canOperate && (match.state === "LIVE" || (canCorrect && showCorrection)) && (
                  <button
                    type="button"
                    onClick={addPeriodRow}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-esports)]"
                  >
                    <Plus className="h-3 w-3" />
                    Agregar {meta.periodLabel}
                  </button>
                )}
              </div>

              {periods.map((p, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    disabled={
                      !canOperate ||
                      (match.state !== "LIVE" && !(canCorrect && showCorrection))
                    }
                    value={p.label}
                    onChange={(e) =>
                      setPeriods((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                    className="col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={
                      !canOperate ||
                      (match.state !== "LIVE" && !(canCorrect && showCorrection))
                    }
                    value={p.home}
                    onChange={(e) =>
                      setPeriods((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, home: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={
                      !canOperate ||
                      (match.state !== "LIVE" && !(canCorrect && showCorrection))
                    }
                    value={p.away}
                    onChange={(e) =>
                      setPeriods((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, away: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums"
                  />
                  {canOperate && (match.state === "LIVE" || (canCorrect && showCorrection)) && (
                    <button
                      type="button"
                      onClick={() =>
                        setPeriods((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Eliminar ${p.label}`}
                      className="col-span-1 flex justify-center text-[var(--text-secondary)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canOperate && match.state === "LIVE" && (
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onExecute(() =>
                      services.updateScore(
                        match.id,
                        Number(homeScore),
                        Number(awayScore),
                        periods
                      )
                    )
                  }
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  Guardar Provisional
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onExecute(() =>
                      services.finishMatch(
                        match.id,
                        Number(homeScore),
                        Number(awayScore),
                        periods
                      )
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#EA580C]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finalizar y Oficializar
                </button>
              </div>
            )}

            {/* RF-16 Corrección Autorizada */}
            {canCorrect && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                {!showCorrection ? (
                  <button
                    type="button"
                    onClick={() => setShowCorrection(true)}
                    className="badge-paused inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-extrabold"
                  >
                    <FileWarning className="h-4 w-4" />
                    Corrección Autorizada (RF-16)
                  </button>
                ) : (
                  <div className="badge-paused space-y-2.5 rounded-xl border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold">
                        Corrección Autorizada — Recálculo sin duplicación y Auditoría
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCorrection(false)}
                        className="text-xs underline"
                      >
                        Cancelar
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Justificación obligatoria de corrección oficial"
                      value={correctionReason}
                      onChange={(e) => setCorrectionReason(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      disabled={!correctionReason.trim()}
                      onClick={() => {
                        onExecute(() =>
                          services.correctScore(
                            match.id,
                            Number(homeScore),
                            Number(awayScore),
                            periods,
                            correctionReason
                          )
                        );
                        setShowCorrection(false);
                      }}
                      className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-extrabold text-[#0B0E14] disabled:opacity-40"
                    >
                      Confirmar Corrección Oficial
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Fast Events */}
          {canOperate && match.state === "LIVE" && matchTeams.length > 0 && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                  Registro Rápido de Eventos ({meta.name})
                </h3>
                <PatternBadge pattern="Patrón State + Strategy" />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  aria-label="Equipo"
                  value={selectedTeam?.id ?? ""}
                  onChange={(e) => {
                    const id = e.target.value;
                    setEventParticipantId(id);
                    const found = matchTeams.find((t) => t.id === id);
                    setEventPlayerId(found?.players[0]?.id ?? "");
                  }}
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  {matchTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Jugador"
                  value={eventPlayerId}
                  onChange={(e) => setEventPlayerId(e.target.value)}
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  <option value="">Sin jugador específico</option>
                  {(selectedTeam?.players ?? []).map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.ign ? `${pl.ign} (${pl.name})` : pl.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Tipo de evento"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as MatchEventType)}
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  {allowedEvents.map((ev) => (
                    <option key={ev} value={ev}>
                      {EVENT_TYPE_LABELS[ev]} ({ev})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    aria-label="Minuto o Mapa"
                    value={eventMinute}
                    onChange={(e) => setEventMinute(e.target.value)}
                    placeholder="Min/Mapa"
                    className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 font-mono text-xs text-[var(--text-primary)] tabular-nums"
                  />
                  <input
                    type="number"
                    min={1}
                    aria-label="Valor"
                    value={eventValue}
                    onChange={(e) => setEventValue(e.target.value)}
                    placeholder="Cant."
                    className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 font-mono text-xs text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onExecute(() =>
                    services.registerEvent({
                      matchId: match.id,
                      participantId: selectedTeam?.id ?? "",
                      playerId: eventPlayerId || undefined,
                      eventType,
                      minuteOrPeriod: Number(eventMinute) || 1,
                      value: Number(eventValue) || 1,
                    })
                  )
                }
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-esports)] px-4 text-xs font-extrabold text-white transition hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                Registrar Evento
              </button>
            </div>
          )}

          {/* Event Timeline */}
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
            <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
              Eventos del Encuentro ({match.events.length})
            </h3>
            {match.events.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Sin eventos registrados todavía.</p>
            ) : (
              <ul className="space-y-1.5 text-xs tabular-nums">
                {match.events.map((ev) => {
                  const p = tournament.participants.find((x) => x.id === ev.participantId);
                  const pl = p?.players.find((x) => x.id === ev.playerId);
                  return (
                    <li
                      key={ev.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2"
                    >
                      <span className="text-[var(--text-primary)]">
                        <strong className="text-[var(--accent-live)]">
                          {EVENT_TYPE_LABELS[ev.type]}
                        </strong>{" "}
                        {ev.value > 1 ? `x${ev.value} ` : ""}
                        — {pl ? (pl.ign ?? pl.name) : p?.name ?? ev.participantId}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {meta.periodLabel} {ev.minuteOrPeriod}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

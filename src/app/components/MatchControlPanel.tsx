"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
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
  const allowedEvents = meta.allowedEvents;

  const [homeScore, setHomeScore] = useState("0");
  const [awayScore, setAwayScore] = useState("0");
  const [periods, setPeriods] = useState<MatchPeriod[]>([]);
  const [suspendReason, setSuspendReason] = useState("Pausa técnica / climática");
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
  }, [match, meta.periodLabel, tournament.participants, allowedEvents]);

  if (!match) return null;

  const getName = (id: string | null) =>
    id ? (tournament.participants.find((p) => p.id === id)?.name ?? id) : "TBD";

  const homeTeam = tournament.participants.find((p) => p.id === match.homeParticipantId);
  const awayTeam = tournament.participants.find((p) => p.id === match.awayParticipantId);
  const matchTeams = [homeTeam, awayTeam].filter(
    (x): x is NonNullable<typeof x> => Boolean(x)
  );
  const selectedTeam = matchTeams.find((t) => t.id === eventParticipantId) ?? matchTeams[0];
  const canOperate = (role === "ORGANIZER" || role === "REFEREE") && !match.isBye;
  const badge = MATCH_STATUS_BADGES[match.state] ?? MATCH_STATUS_BADGES.SCHEDULED!;

  const addPeriodRow = () => {
    const num = periods.length + 1;
    setPeriods((prev) => [
      ...prev,
      { number: num, label: `${meta.periodLabel} ${num}`, home: 0, away: 0 },
    ]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Planillero en Vivo"
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[#243047] bg-[#0f1624] p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1e293b] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                {match.matchLabel ?? `${match.phaseName} · Ronda ${match.round}`}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}>
                {badge.label}
              </span>
            </div>
            <h2 className="mt-1 text-xl font-black text-white">
              {getName(match.homeParticipantId)} vs {getName(match.awayParticipantId)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar planillero"
            className="rounded-lg border border-[#243047] p-2 text-slate-400 hover:bg-[#1a2438] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* State Controls */}
          {canOperate && (
            <div className="rounded-xl border border-[#243047] bg-[#111827] p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Control de Estado del Encuentro (Patrón State)
              </h3>
              <div className="flex flex-wrap gap-2">
                {match.state === "SCHEDULED" && (
                  <button
                    type="button"
                    onClick={() => onExecute(() => services.startMatch(match.id))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Iniciar Partido
                  </button>
                )}
                {match.state === "LIVE" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onExecute(() => services.halftimeMatch(match.id))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950"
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
                {match.state === "SCHEDULED" && (
                  <button
                    type="button"
                    onClick={() =>
                      onExecute(() => services.suspendMatch(match.id, suspendReason))
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Suspender
                  </button>
                )}
                {match.state === "HALFTIME" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onExecute(() => services.resumeMatch(match.id))}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950"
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-extrabold text-slate-950"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Recuperar Estado Previo ({match.previousSuspendedState ?? "PREV"})
                  </button>
                )}
              </div>

              {(match.state === "SCHEDULED" ||
                match.state === "LIVE" ||
                match.state === "HALFTIME") && (
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] text-slate-400">Motivo suspensión:</span>
                  <input
                    type="text"
                    value={suspendReason}
                    onChange={(e) => setSuspendReason(e.target.value)}
                    className="flex-1 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 py-1 text-xs text-white"
                  />
                </div>
              )}
              {match.state === "SUSPENDED" && match.suspensionReason && (
                <p className="text-xs text-amber-300">
                  Motivo registrado: {match.suspensionReason}
                </p>
              )}
            </div>
          )}

          {/* Global Score & Periods/Maps Editor */}
          <div className="rounded-xl border border-[#243047] bg-[#111827] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Marcador Global y Parciales / Mapas
              </h3>
              <span className="text-xs font-semibold text-slate-400">
                {match.score.isOfficial ? "Oficial" : "Provisional"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                {getName(match.homeParticipantId)}
                <input
                  type="number"
                  min={0}
                  disabled={!canOperate || (match.state !== "LIVE" && match.state !== "FINISHED")}
                  value={homeScore}
                  onChange={(e) => setHomeScore(e.target.value)}
                  className="min-h-11 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-3 text-lg font-black text-white disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                {getName(match.awayParticipantId)}
                <input
                  type="number"
                  min={0}
                  disabled={!canOperate || (match.state !== "LIVE" && match.state !== "FINISHED")}
                  value={awayScore}
                  onChange={(e) => setAwayScore(e.target.value)}
                  className="min-h-11 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-3 text-lg font-black text-white disabled:opacity-50"
                />
              </label>
            </div>

            {/* Periods / Maps breakdown */}
            <div className="space-y-2 border-t border-[#1e293b] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400">
                  Desglose por {meta.periodLabel}s
                </span>
                {canOperate && (match.state === "LIVE" || match.state === "FINISHED") && (
                  <button
                    type="button"
                    onClick={addPeriodRow}
                    className="inline-flex items-center gap-1 rounded-md border border-[#2c3b57] bg-[#0b101b] px-2.5 py-1 text-[11px] font-bold text-cyan-300"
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
                    disabled={!canOperate || (match.state !== "LIVE" && match.state !== "FINISHED")}
                    value={p.label}
                    onChange={(e) =>
                      setPeriods((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                    className="col-span-5 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={!canOperate || (match.state !== "LIVE" && match.state !== "FINISHED")}
                    value={p.home}
                    onChange={(e) =>
                      setPeriods((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, home: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="col-span-3 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={!canOperate || (match.state !== "LIVE" && match.state !== "FINISHED")}
                    value={p.away}
                    onChange={(e) =>
                      setPeriods((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, away: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="col-span-3 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 py-1.5 text-xs font-bold text-white"
                  />
                  {canOperate && (match.state === "LIVE" || match.state === "FINISHED") && (
                    <button
                      type="button"
                      onClick={() =>
                        setPeriods((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 flex justify-center text-slate-400 hover:text-rose-400"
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
                  className="rounded-lg border border-[#2c3b57] bg-[#0b101b] px-4 py-2 text-xs font-bold text-white hover:border-slate-400"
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finalizar y Oficializar
                </button>
              </div>
            )}

            {match.state === "FINISHED" && role === "ORGANIZER" && (
              <div className="space-y-2 border-t border-[#1e293b] pt-3">
                <span className="block text-xs font-bold text-amber-300">
                  Corrección Oficial (Solo Organizador)
                </span>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Justificación obligatoria de corrección"
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                    className="flex-1 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onExecute(() =>
                        services.correctScore(
                          match.id,
                          Number(homeScore),
                          Number(awayScore),
                          periods,
                          correctionReason
                        )
                      )
                    }
                    className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950"
                  >
                    Corregir Oficial
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Discipline Events */}
          {canOperate && match.state === "LIVE" && matchTeams.length > 0 && (
            <div className="rounded-xl border border-[#243047] bg-[#111827] p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Registrar Evento ({meta.name})
              </h3>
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
                  className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 text-xs text-white"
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
                  className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 text-xs text-white"
                >
                  <option value="">Sin jugador específico</option>
                  {(selectedTeam?.players ?? []).map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Tipo de evento"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as MatchEventType)}
                  className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 text-xs text-white"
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
                    aria-label="Minuto o mapa"
                    placeholder="Min/Mapa"
                    value={eventMinute}
                    onChange={(e) => setEventMinute(e.target.value)}
                    className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    aria-label="Cantidad"
                    placeholder="Cant."
                    value={eventValue}
                    onChange={(e) => setEventValue(e.target.value)}
                    className="min-h-10 rounded-lg border border-[#2c3b57] bg-[#0b101b] px-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onExecute(() =>
                    services.registerEvent({
                      matchId: match.id,
                      participantId: selectedTeam!.id,
                      playerId: eventPlayerId || undefined,
                      eventType,
                      minuteOrPeriod: Number(eventMinute) || 1,
                      value: Number(eventValue) || 1,
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar Evento
              </button>
            </div>
          )}

          {/* Event Timeline */}
          <div className="rounded-xl border border-[#243047] bg-[#111827] p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Acta de Eventos ({match.events.length})
            </h3>
            {match.events.length === 0 ? (
              <p className="text-xs text-slate-500">No hay eventos registrados aún.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {match.events.map((ev) => {
                  const team = tournament.participants.find(
                    (p) => p.id === ev.participantId
                  );
                  const player = team?.players.find((pl) => pl.id === ev.playerId);
                  return (
                    <li
                      key={ev.id}
                      className="flex items-center justify-between rounded-lg border border-[#1e293b] bg-[#0b101b] px-3 py-2"
                    >
                      <span>
                        <strong className="text-cyan-300">
                          {EVENT_TYPE_LABELS[ev.type]}
                        </strong>{" "}
                        {ev.value > 1 ? `×${ev.value} ` : ""}
                        — {player ? player.name : team?.name ?? ev.participantId}{" "}
                        <span className="text-slate-500">({team?.shortName})</span>
                      </span>
                      <span className="font-mono text-slate-400">
                        {meta.category === "ESPORTS" ? `M${ev.minuteOrPeriod}` : `${ev.minuteOrPeriod}'`}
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

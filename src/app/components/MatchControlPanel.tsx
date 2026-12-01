"use client";

import React, { useState } from "react";
import {
  MODALITY_ALLOWED_EVENTS,
  MatchEventType,
  UserRole,
} from "@/domain/entities/types";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";

interface MatchControlPanelProps {
  tournament: SerializedTournament | null;
  role: UserRole;
  onExecute: (payload: Record<string, unknown>) => Promise<boolean>;
}

const TOURNAMENT_STATE_BADGES: Record<SerializedTournament["state"], string> = {
  DRAFT: "Borrador",
  REGISTRATION_OPEN: "Inscripciones Abiertas",
  IN_PROGRESS: "En Curso",
  PAUSED: "Pausado",
  FINALIZED: "Finalizado",
};

const MATCH_STATE_BADGES: Record<string, string> = {
  SCHEDULED: "Programado",
  LIVE: "En Vivo",
  HALFTIME: "Entretiempo",
  SUSPENDED: "Suspendido",
  FINISHED: "Finalizado",
};

export function MatchControlPanel({
  tournament,
  role,
  onExecute,
}: MatchControlPanelProps) {
  const [participantName, setParticipantName] = useState("");
  const [playersCsv, setPlayersCsv] = useState("");
  const [scoreInputs, setScoreInputs] = useState<Record<string, { home: string; away: string }>>({});
  const [eventForm, setEventForm] = useState<{
    matchId: string;
    participantId: string;
    playerId: string;
    eventType: MatchEventType;
    minute: string;
  }>({
    matchId: "",
    participantId: "",
    playerId: "",
    eventType: "GOAL",
    minute: "15",
  });
  const [correctionReason, setCorrectionReason] = useState("");

  if (!tournament) {
    return (
      <section className="rounded-xl border border-slate-300 bg-white p-6">
        <p className="text-sm text-slate-600">
          Selecciona o crea un torneo para administrar inscripciones, estados y encuentros.
        </p>
      </section>
    );
  }

  const getParticipantName = (id: string | null) => {
    if (!id) return "Por definir (TBD)";
    return tournament.participants.find((p) => p.id === id)?.name ?? id;
  };

  const getScoreDraft = (matchId: string, fallbackHome: number, fallbackAway: number) => {
    return scoreInputs[matchId] ?? { home: String(fallbackHome), away: String(fallbackAway) };
  };

  const handleRegisterParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantName.trim()) return;
    const players = playersCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const ok = await onExecute({
      action: "REGISTER_PARTICIPANT",
      tournamentId: tournament.id,
      participantName: participantName.trim(),
      players,
    });
    if (ok) {
      setParticipantName("");
      setPlayersCsv("");
    }
  };

  const allowedEvents = MODALITY_ALLOWED_EVENTS[tournament.modality];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{tournament.name}</h2>
            <p className="text-sm text-slate-600">
              Estado:{" "}
              <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-900">
                {TOURNAMENT_STATE_BADGES[tournament.state]}
              </span>{" "}
              {tournament.state === "REGISTRATION_OPEN" &&
                (tournament.registrationClosed
                  ? "(Inscripciones Cerradas)"
                  : "(Inscripciones Habilitadas)")}
              {" · "}Versión: v{tournament.version}
            </p>
          </div>

          {role === "ORGANIZER" && (
            <div className="flex flex-wrap gap-2">
              {tournament.state === "DRAFT" && (
                <button
                  type="button"
                  onClick={() =>
                    onExecute({ action: "OPEN_REGISTRATION", tournamentId: tournament.id })
                  }
                  className="min-h-11 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Abrir Inscripciones
                </button>
              )}
              {tournament.state === "REGISTRATION_OPEN" && !tournament.registrationClosed && (
                <button
                  type="button"
                  onClick={() =>
                    onExecute({ action: "CLOSE_REGISTRATION", tournamentId: tournament.id })
                  }
                  className="min-h-11 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
                >
                  Cerrar Inscripciones
                </button>
              )}
              {tournament.state === "REGISTRATION_OPEN" && tournament.registrationClosed && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onExecute({ action: "GENERATE_FIXTURE", tournamentId: tournament.id })
                    }
                    className="min-h-11 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Generar Fixture
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onExecute({ action: "START_TOURNAMENT", tournamentId: tournament.id })
                    }
                    className="min-h-11 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Iniciar Torneo
                  </button>
                </>
              )}
              {tournament.state === "IN_PROGRESS" && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onExecute({
                        action: "PAUSE_TOURNAMENT",
                        tournamentId: tournament.id,
                        reason: "Pausa administrativa desde panel",
                      })
                    }
                    className="min-h-11 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Pausar Torneo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onExecute({ action: "FINALIZE_TOURNAMENT", tournamentId: tournament.id })
                    }
                    className="min-h-11 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Finalizar Torneo
                  </button>
                </>
              )}
              {tournament.state === "PAUSED" && (
                <button
                  type="button"
                  onClick={() =>
                    onExecute({ action: "RESUME_TOURNAMENT", tournamentId: tournament.id })
                  }
                  className="min-h-11 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  Reanudar Torneo
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onExecute({
                    action: "TOGGLE_PUBLISH",
                    tournamentId: tournament.id,
                    isPublished: !tournament.isPublished,
                  })
                }
                className="min-h-11 rounded-lg border border-slate-400 px-4 py-2 text-xs font-semibold text-slate-800"
              >
                {tournament.isPublished ? "Ocultar Portal Público" : "Publicar en Portal"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="text-sm font-bold text-slate-800">
            Participantes inscritos ({tournament.participants.length} / {tournament.capacity.max})
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {tournament.participants.map((p) => (
              <span
                key={p.id}
                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
              >
                {p.name} ({p.players.length} jug.)
              </span>
            ))}
          </div>

          {role === "ORGANIZER" &&
            tournament.state === "REGISTRATION_OPEN" &&
            !tournament.registrationClosed && (
              <form onSubmit={handleRegisterParticipant} className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="prt-name" className="text-xs font-medium text-slate-700">
                    Nuevo equipo / participante
                  </label>
                  <input
                    id="prt-name"
                    type="text"
                    required
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="Ej. Sistemas FC"
                    className="min-h-11 rounded-lg border border-slate-400 px-3 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="prt-players" className="text-xs font-medium text-slate-700">
                    Jugadores (separados por coma)
                  </label>
                  <input
                    id="prt-players"
                    type="text"
                    value={playersCsv}
                    onChange={(e) => setPlayersCsv(e.target.value)}
                    placeholder="Ej. Juan Pérez, Ana Díaz"
                    className="min-h-11 rounded-lg border border-slate-400 px-3 text-sm"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="min-h-11 w-full rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Inscribir Participante
                  </button>
                </div>
              </form>
            )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
        <h3 className="text-lg font-bold text-slate-900">
          Control de Partidos y Marcadores (Patrón State)
        </h3>
        {tournament.matches.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">
            Aún no hay encuentros generados. Cierra inscripciones y genera el fixture.
          </p>
        ) : (
          <div className="mt-4 grid gap-4">
            {tournament.matches.map((match) => {
              const draft = getScoreDraft(match.id, match.score.home, match.score.away);
              const canOperate = role === "ORGANIZER" || role === "REFEREE";
              const homeObj = tournament.participants.find(
                (p) => p.id === match.homeParticipantId
              );
              const awayObj = tournament.participants.find(
                (p) => p.id === match.awayParticipantId
              );
              const matchParticipants = [homeObj, awayObj].filter(Boolean);

              return (
                <article
                  key={match.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {match.phaseName}
                        {match.groupName ? ` · ${match.groupName}` : ""} · Jornada {match.round}
                      </span>
                      <h4 className="text-base font-bold text-slate-900">
                        {getParticipantName(match.homeParticipantId)} vs{" "}
                        {getParticipantName(match.awayParticipantId)}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-800 ring-1 ring-slate-300">
                        {MATCH_STATE_BADGES[match.state] ?? match.state}
                      </span>
                      <span className="rounded-md bg-slate-900 px-3 py-1 text-sm font-bold text-white">
                        {match.score.home} - {match.score.away}{" "}
                        {match.score.isOfficial ? "(Oficial)" : "(Prov.)"}
                      </span>
                    </div>
                  </div>

                  {canOperate && !match.isBye && (
                    <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-slate-200 pt-3">
                      <div className="flex flex-wrap gap-2">
                        {match.state === "SCHEDULED" && (
                          <button
                            type="button"
                            onClick={() =>
                              onExecute({
                                action: "START_MATCH",
                                tournamentId: tournament.id,
                                matchId: match.id,
                              })
                            }
                            className="min-h-10 rounded-md bg-teal-700 px-3 text-xs font-semibold text-white"
                          >
                            Iniciar Partido
                          </button>
                        )}
                        {match.state === "LIVE" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onExecute({
                                  action: "HALFTIME_MATCH",
                                  tournamentId: tournament.id,
                                  matchId: match.id,
                                })
                              }
                              className="min-h-10 rounded-md bg-amber-600 px-3 text-xs font-semibold text-white"
                            >
                              Entretiempo
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onExecute({
                                  action: "SUSPEND_MATCH",
                                  tournamentId: tournament.id,
                                  matchId: match.id,
                                  reason: "Suspensión por incidencia climática/reglamentaria",
                                })
                              }
                              className="min-h-10 rounded-md bg-rose-700 px-3 text-xs font-semibold text-white"
                            >
                              Suspender
                            </button>
                          </>
                        )}
                        {match.state === "HALFTIME" && (
                          <button
                            type="button"
                            onClick={() =>
                              onExecute({
                                action: "RESUME_MATCH",
                                tournamentId: tournament.id,
                                matchId: match.id,
                              })
                            }
                            className="min-h-10 rounded-md bg-teal-700 px-3 text-xs font-semibold text-white"
                          >
                            Reanudar
                          </button>
                        )}
                        {match.state === "SUSPENDED" && (
                          <button
                            type="button"
                            onClick={() =>
                              onExecute({
                                action: "RECOVER_MATCH",
                                tournamentId: tournament.id,
                                matchId: match.id,
                              })
                            }
                            className="min-h-10 rounded-md bg-indigo-700 px-3 text-xs font-semibold text-white"
                          >
                            Recuperar Estado Previo
                          </button>
                        )}
                      </div>

                      {match.state === "LIVE" && (
                        <div className="flex flex-wrap items-end gap-2">
                          <label className="flex flex-col text-xs font-medium text-slate-700">
                            Local
                            <input
                              type="number"
                              min={0}
                              value={draft.home}
                              onChange={(e) =>
                                setScoreInputs((prev) => ({
                                  ...prev,
                                  [match.id]: { ...draft, home: e.target.value },
                                }))
                              }
                              className="min-h-10 w-20 rounded border border-slate-400 bg-white px-2 text-sm"
                            />
                          </label>
                          <label className="flex flex-col text-xs font-medium text-slate-700">
                            Visitante
                            <input
                              type="number"
                              min={0}
                              value={draft.away}
                              onChange={(e) =>
                                setScoreInputs((prev) => ({
                                  ...prev,
                                  [match.id]: { ...draft, away: e.target.value },
                                }))
                              }
                              className="min-h-10 w-20 rounded border border-slate-400 bg-white px-2 text-sm"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              onExecute({
                                action: "UPDATE_SCORE",
                                tournamentId: tournament.id,
                                matchId: match.id,
                                score: {
                                  home: Number(draft.home),
                                  away: Number(draft.away),
                                  sets:
                                    tournament.modality === "SETS"
                                      ? [{ home: Number(draft.home), away: Number(draft.away) }]
                                      : undefined,
                                },
                              })
                            }
                            className="min-h-10 rounded-md border border-slate-500 bg-white px-3 text-xs font-semibold text-slate-800"
                          >
                            Guardar Provisional
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onExecute({
                                action: "FINISH_MATCH",
                                tournamentId: tournament.id,
                                matchId: match.id,
                                score: {
                                  home: Number(draft.home),
                                  away: Number(draft.away),
                                  sets:
                                    tournament.modality === "SETS"
                                      ? [{ home: Number(draft.home), away: Number(draft.away) }]
                                      : undefined,
                                },
                              })
                            }
                            className="min-h-10 rounded-md bg-emerald-700 px-3 text-xs font-semibold text-white"
                          >
                            Confirmar Oficial
                          </button>
                        </div>
                      )}

                      {match.state === "FINISHED" && role === "ORGANIZER" && (
                        <div className="flex flex-wrap items-end gap-2">
                          <label className="flex flex-col text-xs font-medium text-slate-700">
                            Corregir L
                            <input
                              type="number"
                              min={0}
                              value={draft.home}
                              onChange={(e) =>
                                setScoreInputs((prev) => ({
                                  ...prev,
                                  [match.id]: { ...draft, home: e.target.value },
                                }))
                              }
                              className="min-h-10 w-16 rounded border border-slate-400 bg-white px-2 text-sm"
                            />
                          </label>
                          <label className="flex flex-col text-xs font-medium text-slate-700">
                            Corregir V
                            <input
                              type="number"
                              min={0}
                              value={draft.away}
                              onChange={(e) =>
                                setScoreInputs((prev) => ({
                                  ...prev,
                                  [match.id]: { ...draft, away: e.target.value },
                                }))
                              }
                              className="min-h-10 w-16 rounded border border-slate-400 bg-white px-2 text-sm"
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Justificación de corrección"
                            value={correctionReason}
                            onChange={(e) => setCorrectionReason(e.target.value)}
                            className="min-h-10 rounded border border-slate-400 bg-white px-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onExecute({
                                action: "CORRECT_SCORE",
                                tournamentId: tournament.id,
                                matchId: match.id,
                                score: { home: Number(draft.home), away: Number(draft.away) },
                                reason: correctionReason || "Corrección administrativa",
                              })
                            }
                            className="min-h-10 rounded-md bg-slate-800 px-3 text-xs font-semibold text-white"
                          >
                            Corregir Oficial
                          </button>
                        </div>
                      )}

                      {match.state === "LIVE" && matchParticipants.length > 0 && (
                        <div className="mt-2 flex w-full flex-wrap items-end gap-2 border-t border-slate-200 pt-2">
                          <select
                            aria-label="Equipo del evento"
                            value={
                              eventForm.matchId === match.id
                                ? eventForm.participantId
                                : matchParticipants[0]!.id
                            }
                            onChange={(e) =>
                              setEventForm((prev) => ({
                                ...prev,
                                matchId: match.id,
                                participantId: e.target.value,
                                playerId: "",
                              }))
                            }
                            className="min-h-10 rounded border border-slate-400 bg-white px-2 text-xs"
                          >
                            {matchParticipants.map((mp) => (
                              <option key={mp!.id} value={mp!.id}>
                                {mp!.name}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Tipo de evento"
                            value={
                              eventForm.matchId === match.id
                                ? eventForm.eventType
                                : allowedEvents[0]!
                            }
                            onChange={(e) =>
                              setEventForm((prev) => ({
                                ...prev,
                                matchId: match.id,
                                eventType: e.target.value as MatchEventType,
                              }))
                            }
                            className="min-h-10 rounded border border-slate-400 bg-white px-2 text-xs"
                          >
                            {allowedEvents.map((ev) => (
                              <option key={ev} value={ev}>
                                {ev}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            min={1}
                            aria-label="Minuto o periodo"
                            value={eventForm.matchId === match.id ? eventForm.minute : "15"}
                            onChange={(e) =>
                              setEventForm((prev) => ({
                                ...prev,
                                matchId: match.id,
                                minute: e.target.value,
                              }))
                            }
                            className="min-h-10 w-20 rounded border border-slate-400 bg-white px-2 text-xs"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              const targetPartId =
                                eventForm.matchId === match.id && eventForm.participantId
                                  ? eventForm.participantId
                                  : matchParticipants[0]!.id;
                              const targetPart = tournament.participants.find(
                                (p) => p.id === targetPartId
                              );
                              onExecute({
                                action: "REGISTER_EVENT",
                                tournamentId: tournament.id,
                                matchId: match.id,
                                participantId: targetPartId,
                                playerId: targetPart?.players[0]?.id,
                                eventType:
                                  eventForm.matchId === match.id
                                    ? eventForm.eventType
                                    : allowedEvents[0]!,
                                minuteOrPeriod: Number(
                                  eventForm.matchId === match.id ? eventForm.minute : "15"
                                ),
                              });
                            }}
                            className="min-h-10 rounded-md bg-slate-700 px-3 text-xs font-semibold text-white"
                          >
                            Registrar Evento ({match.events.length})
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

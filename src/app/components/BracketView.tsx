"use client";

import React from "react";
import { GitBranch, Play, Sparkles, Swords } from "lucide-react";
import { SERIES_FORMAT_LABELS, UserRole } from "@/domain/entities/types";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { MATCH_STATUS_BADGES } from "./types";

interface BracketViewProps {
  tournament: SerializedTournament;
  role: UserRole;
  onSelectMatch: (matchId: string) => void;
  onGenerateSwissRound?: () => void;
}

type SerializedMatch = SerializedTournament["matches"][number];

function MatchCard({
  match,
  tournament,
  role,
  onSelectMatch,
}: {
  match: SerializedMatch;
  tournament: SerializedTournament;
  role: UserRole;
  onSelectMatch: (matchId: string) => void;
}) {
  const getName = (id: string | null) => {
    if (!id) return match.isBye ? "BYE" : "Por definir (TBD)";
    return tournament.participants.find((p) => p.id === id)?.name ?? id;
  };
  const getTag = (id: string | null) => {
    if (!id) return "--";
    return tournament.participants.find((p) => p.id === id)?.shortName ?? "--";
  };

  const statusBadge = MATCH_STATUS_BADGES[match.state] ?? MATCH_STATUS_BADGES.SCHEDULED!;
  const winnerId =
    match.state === "FINISHED" && !match.isBye
      ? match.score.home > match.score.away
        ? match.homeParticipantId
        : match.score.away > match.score.home
          ? match.awayParticipantId
          : null
      : null;

  const canOperate = (role === "ORGANIZER" || role === "REFEREE") && !match.isBye;
  const periods = match.score.periods ?? [];

  return (
    <div
      className={`rounded-xl border p-3 transition ${
        match.state === "LIVE"
          ? "border-rose-500/60 bg-[#181526] shadow-lg shadow-rose-500/10"
          : "border-[#243047] bg-[#0d1320] hover:border-slate-500"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
        <span className="text-slate-400">
          {match.matchLabel ?? `${match.phaseName} · R${match.round}`}
        </span>
        <span className={`rounded-full border px-2 py-0.5 ${statusBadge.className}`}>
          {statusBadge.label}
        </span>
      </div>

      <div className="space-y-1.5">
        <div
          className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
            winnerId && winnerId === match.homeParticipantId
              ? "bg-emerald-500/15 font-bold text-emerald-200"
              : "bg-[#131b2c] text-slate-200"
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            <span className="rounded bg-[#1e293b] px-1.5 py-0.5 text-[10px] font-black text-slate-300">
              {getTag(match.homeParticipantId)}
            </span>
            <span className="truncate">{getName(match.homeParticipantId)}</span>
          </div>
          <span className="ml-2 font-mono text-sm font-black text-white">
            {match.isBye ? "-" : match.score.home}
          </span>
        </div>

        <div
          className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
            winnerId && winnerId === match.awayParticipantId
              ? "bg-emerald-500/15 font-bold text-emerald-200"
              : "bg-[#131b2c] text-slate-200"
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            <span className="rounded bg-[#1e293b] px-1.5 py-0.5 text-[10px] font-black text-slate-300">
              {getTag(match.awayParticipantId)}
            </span>
            <span className="truncate">{getName(match.awayParticipantId)}</span>
          </div>
          <span className="ml-2 font-mono text-sm font-black text-white">
            {match.isBye ? "-" : match.score.away}
          </span>
        </div>
      </div>

      {periods.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {periods.map((p) => (
            <span
              key={p.number}
              className="rounded border border-[#243047] bg-[#0b101b] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300"
            >
              {p.label}: {p.home}-{p.away}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between border-t border-[#1e293b] pt-2">
        <span className="text-[10px] text-slate-500">
          {SERIES_FORMAT_LABELS[match.seriesFormat ?? tournament.seriesFormat]}
          {match.events.length > 0 ? ` · ${match.events.length} eventos` : ""}
        </span>
        {!match.isBye && (
          <button
            type="button"
            onClick={() => onSelectMatch(match.id)}
            className="inline-flex items-center gap-1 rounded-md bg-[#1d283d] px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
          >
            <Play className="h-3 w-3" />
            {canOperate ? "Planillero" : "Detalle"}
          </button>
        )}
      </div>
    </div>
  );
}

function BracketColumns({
  title,
  accentClass,
  matches,
  tournament,
  role,
  onSelectMatch,
}: {
  title: string;
  accentClass: string;
  matches: SerializedMatch[];
  tournament: SerializedTournament;
  role: UserRole;
  onSelectMatch: (matchId: string) => void;
}) {
  if (matches.length === 0) return null;
  const rounds = Array.from(new Set(matches.map((m) => m.round))).sort((a, b) => a - b);

  return (
    <div className="space-y-3 rounded-2xl border border-[#243047] bg-[#111827] p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <GitBranch className={`h-4 w-4 ${accentClass}`} />
        <h3 className={`text-sm font-black uppercase tracking-wider ${accentClass}`}>
          {title}
        </h3>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {rounds.map((round) => {
          const roundMatches = matches
            .filter((m) => m.round === round)
            .sort((a, b) => (a.matchOrder ?? 0) - (b.matchOrder ?? 0));
          const headerLabel =
            roundMatches[0]?.matchLabel?.replace(/\s+\d+$/, "") ?? `Ronda ${round}`;

          return (
            <div key={round} className="min-w-[270px] flex-1 space-y-3">
              <div className="rounded-lg border border-[#1e293b] bg-[#0b101b] px-3 py-1.5 text-center text-xs font-extrabold uppercase tracking-wide text-slate-300">
                {headerLabel}
              </div>
              <div className="flex flex-col justify-around gap-3">
                {roundMatches.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    tournament={tournament}
                    role={role}
                    onSelectMatch={onSelectMatch}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BracketView({
  tournament,
  role,
  onSelectMatch,
  onGenerateSwissRound,
}: BracketViewProps) {
  if (tournament.matches.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-[#2c3b57] bg-[#111827] p-10 text-center">
        <Swords className="mx-auto h-8 w-8 text-slate-500" />
        <h3 className="mt-3 text-base font-bold text-white">
          Fixture aún no generado
        </h3>
        <p className="mt-1 text-sm text-slate-400">
          Inscribe al menos {tournament.capacity.min} participantes, cierra inscripciones y
          genera el fixture desde la barra superior de estado.
        </p>
      </section>
    );
  }

  if (tournament.format === "DOUBLE_ELIMINATION") {
    const upper = tournament.matches.filter((m) => m.bracketSide === "UPPER");
    const lower = tournament.matches.filter((m) => m.bracketSide === "LOWER");
    const grandFinal = tournament.matches.filter((m) => m.bracketSide === "GRAND_FINAL");

    return (
      <div className="space-y-6">
        <BracketColumns
          title="Upper Bracket"
          accentClass="text-emerald-400"
          matches={upper}
          tournament={tournament}
          role={role}
          onSelectMatch={onSelectMatch}
        />
        <BracketColumns
          title="Lower Bracket"
          accentClass="text-amber-400"
          matches={lower}
          tournament={tournament}
          role={role}
          onSelectMatch={onSelectMatch}
        />
        <BracketColumns
          title="Grand Final"
          accentClass="text-cyan-300"
          matches={grandFinal}
          tournament={tournament}
          role={role}
          onSelectMatch={onSelectMatch}
        />
      </div>
    );
  }

  if (tournament.format === "SINGLE_ELIMINATION") {
    return (
      <BracketColumns
        title="Eliminación Directa"
        accentClass="text-emerald-400"
        matches={tournament.matches}
        tournament={tournament}
        role={role}
        onSelectMatch={onSelectMatch}
      />
    );
  }

  if (tournament.format === "GROUPS_PLAYOFFS") {
    const groupMatches = tournament.matches.filter((m) => !m.isKnockoutMatch);
    const playoffMatches = tournament.matches.filter((m) => m.isKnockoutMatch);
    const groupNames = Array.from(
      new Set(groupMatches.map((m) => m.groupName ?? "Grupo"))
    ).sort();

    return (
      <div className="space-y-6">
        <div className="grid gap-5 lg:grid-cols-2">
          {groupNames.map((gName) => {
            const gList = groupMatches.filter((m) => m.groupName === gName);
            return (
              <div
                key={gName}
                className="space-y-3 rounded-2xl border border-[#243047] bg-[#111827] p-4"
              >
                <h3 className="text-sm font-black uppercase tracking-wider text-emerald-300">
                  {gName}
                </h3>
                <div className="grid gap-3">
                  {gList.map((m) => (
                    <MatchCard
                      key={m.id}
                      match={m}
                      tournament={tournament}
                      role={role}
                      onSelectMatch={onSelectMatch}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <BracketColumns
          title="Playoffs / Llaves Finales"
          accentClass="text-cyan-300"
          matches={playoffMatches}
          tournament={tournament}
          role={role}
          onSelectMatch={onSelectMatch}
        />
      </div>
    );
  }

  // ROUND_ROBIN or SWISS_STAGE
  const rounds = Array.from(new Set(tournament.matches.map((m) => m.round))).sort(
    (a, b) => a - b
  );
  const allCurrentFinished = tournament.matches.every((m) => m.state === "FINISHED");

  return (
    <div className="space-y-5">
      {tournament.format === "SWISS_STAGE" &&
        role === "ORGANIZER" &&
        tournament.state === "IN_PROGRESS" &&
        onGenerateSwissRound && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
            <div>
              <p className="text-sm font-bold text-cyan-200">
                Formato Suizo — Rondas por Récord (W-L)
              </p>
              <p className="text-xs text-cyan-100/75">
                {allCurrentFinished
                  ? "Todos los encuentros actuales finalizaron. Puedes emparejar la siguiente ronda."
                  : "Finaliza todos los partidos de la ronda actual para emparejar la siguiente."}
              </p>
            </div>
            <button
              type="button"
              disabled={!allCurrentFinished}
              onClick={onGenerateSwissRound}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-40"
            >
              <Sparkles className="h-4 w-4" />
              Generar Siguiente Ronda
            </button>
          </div>
        )}

      <div className="space-y-5">
        {rounds.map((round) => {
          const rMatches = tournament.matches.filter((m) => m.round === round);
          return (
            <section
              key={round}
              className="space-y-3 rounded-2xl border border-[#243047] bg-[#111827] p-5"
            >
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                Jornada / Ronda {round}
              </h3>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {rMatches.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    tournament={tournament}
                    role={role}
                    onSelectMatch={onSelectMatch}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

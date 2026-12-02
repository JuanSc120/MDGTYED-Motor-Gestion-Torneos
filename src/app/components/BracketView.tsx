"use client";

import React from "react";
import { Eye, GitBranch, Play, Sparkles, Swords } from "lucide-react";
import { SERIES_FORMAT_LABELS, UserRole } from "@/domain/entities/types";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { DISCIPLINE_ACCENT_HEX } from "@/components/BrandLogos";
import { TeamCrest } from "@/components/TeamCrest";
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
  const accent = DISCIPLINE_ACCENT_HEX[tournament.disciplineId];

  const getParticipant = (id: string | null) =>
    id ? tournament.participants.find((p) => p.id === id) : undefined;

  const homeTeam = getParticipant(match.homeParticipantId);
  const awayTeam = getParticipant(match.awayParticipantId);

  const getName = (id: string | null, team?: ReturnType<typeof getParticipant>) => {
    if (!id) return match.isBye ? "BYE" : "Por definir (TBD)";
    return team?.name ?? id;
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
  const getSeed = (id: string | null) => {
    if (!id) return null;
    const idx = tournament.participants.findIndex((p) => p.id === id);
    return idx >= 0 ? idx + 1 : null;
  };
  const homeSeed = getSeed(match.homeParticipantId);
  const awaySeed = getSeed(match.awayParticipantId);

  return (
    <div
      className={`relative rounded-xl border p-3 shadow-[var(--shadow-card)] transition ${
        match.state === "LIVE"
          ? "border-[var(--accent-live)]/65 bg-[var(--bg-surface)]"
          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
        <span className="font-mono text-[var(--text-secondary)] tabular-nums">
          {match.matchLabel ?? `${match.phaseName} · R${match.round}`}
        </span>
        <span className={`rounded-full border px-2 py-0.5 ${statusBadge.className}`}>
          {match.state === "LIVE" && (
            <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#F43F5E]" />
          )}
          {statusBadge.label}
        </span>
      </div>

      <div className="space-y-1.5">
        <div
          className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-xs ${
            winnerId && winnerId === match.homeParticipantId
              ? "font-bold text-[var(--text-primary)]"
              : "border-transparent bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          }`}
          style={
            winnerId && winnerId === match.homeParticipantId
              ? {
                  backgroundColor: "var(--winner-row-bg)",
                  borderColor: "var(--winner-row-border)",
                }
              : undefined
          }
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-4 shrink-0 font-mono text-[10px] font-bold text-[var(--text-muted)] tabular-nums">
              {homeSeed ? `#${homeSeed}` : "--"}
            </span>
            {homeTeam ? (
              <TeamCrest
                tag={homeTeam.tag ?? homeTeam.shortName}
                primaryColor={homeTeam.primaryColor}
                secondaryColor={homeTeam.secondaryColor}
                crestStyle={homeTeam.crestStyle}
                crestIcon={homeTeam.crestIcon}
                customLogoUrl={homeTeam.customLogoUrl}
                size={24}
              />
            ) : (
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] font-mono text-[9px] font-bold text-[var(--text-muted)]">
                --
              </span>
            )}
            <span className="truncate">{getName(match.homeParticipantId, homeTeam)}</span>
          </div>
          <span
            className={`ml-2 inline-flex min-w-[26px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-xs font-black tabular-nums ${
              winnerId && winnerId === match.homeParticipantId
                ? "bg-[var(--accent-esports)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            }`}
          >
            {match.isBye ? "-" : match.score.home}
          </span>
        </div>

        <div
          className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-xs ${
            winnerId && winnerId === match.awayParticipantId
              ? "font-bold text-[var(--text-primary)]"
              : "border-transparent bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          }`}
          style={
            winnerId && winnerId === match.awayParticipantId
              ? {
                  backgroundColor: "var(--winner-row-bg)",
                  borderColor: "var(--winner-row-border)",
                }
              : undefined
          }
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-4 shrink-0 font-mono text-[10px] font-bold text-[var(--text-muted)] tabular-nums">
              {awaySeed ? `#${awaySeed}` : "--"}
            </span>
            {awayTeam ? (
              <TeamCrest
                tag={awayTeam.tag ?? awayTeam.shortName}
                primaryColor={awayTeam.primaryColor}
                secondaryColor={awayTeam.secondaryColor}
                crestStyle={awayTeam.crestStyle}
                crestIcon={awayTeam.crestIcon}
                customLogoUrl={awayTeam.customLogoUrl}
                size={24}
              />
            ) : (
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] font-mono text-[9px] font-bold text-[var(--text-muted)]">
                --
              </span>
            )}
            <span className="truncate">{getName(match.awayParticipantId, awayTeam)}</span>
          </div>
          <span
            className={`ml-2 inline-flex min-w-[26px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-xs font-black tabular-nums ${
              winnerId && winnerId === match.awayParticipantId
                ? "bg-[var(--accent-esports)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            }`}
          >
            {match.isBye ? "-" : match.score.away}
          </span>
        </div>
      </div>

      {periods.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 tabular-nums">
          {periods.map((p) => (
            <span
              key={p.number}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]"
            >
              {p.label}: {p.home}-{p.away}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
        <span className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
          {SERIES_FORMAT_LABELS[match.seriesFormat ?? tournament.seriesFormat]}
          {match.events.length > 0 ? ` · ${match.events.length} ev.` : ""}
        </span>
        {!match.isBye && (
          <button
            type="button"
            onClick={() => onSelectMatch(match.id)}
            style={canOperate ? { borderColor: `${accent}66` } : undefined}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] transition hover:border-[#FF6B2C] hover:bg-[#FF6B2C] hover:text-white"
          >
            {canOperate ? (
              <>
                <Play className="h-3 w-3" style={{ color: accent }} />
                Planillero
              </>
            ) : (
              <>
                <Eye className="h-3 w-3 text-slate-400" />
                Detalle
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

function BracketColumns({
  title,
  accentColor,
  matches,
  tournament,
  role,
  onSelectMatch,
}: {
  title: string;
  accentColor: string;
  matches: SerializedMatch[];
  tournament: SerializedTournament;
  role: UserRole;
  onSelectMatch: (matchId: string) => void;
}) {
  if (matches.length === 0) return null;
  const rounds = Array.from(new Set(matches.map((m) => m.round))).sort((a, b) => a - b);

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-center gap-2">
        <GitBranch className="h-4 w-4" style={{ color: accentColor }} />
        <h3
          className="font-display text-sm font-black uppercase tracking-wider"
          style={{ color: accentColor }}
        >
          {title}
        </h3>
      </div>

      <div className="flex items-stretch overflow-x-auto pb-2">
        {rounds.map((round, rIdx) => {
          const roundMatches = matches
            .filter((m) => m.round === round)
            .sort((a, b) => (a.matchOrder ?? 0) - (b.matchOrder ?? 0));
          const nextRound = rounds[rIdx + 1];
          const nextMatches =
            nextRound !== undefined ? matches.filter((m) => m.round === nextRound) : [];
          const hasNext = nextMatches.length > 0;
          const halvesIntoNext = hasNext && roundMatches.length === nextMatches.length * 2;
          const straightIntoNext = hasNext && roundMatches.length === nextMatches.length;

          const headerLabel =
            roundMatches[0]?.matchLabel?.replace(/\s+\d+$/, "") ?? `Ronda ${round}`;

          return (
            <div key={round} className="flex items-stretch">
              <div className="flex min-w-[285px] flex-col">
                <div className="mb-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-center font-mono text-xs font-extrabold uppercase tracking-wide text-[var(--text-secondary)]">
                  {headerLabel}
                </div>

                {halvesIntoNext ? (
                  <div className="flex flex-1 flex-col justify-around gap-4">
                    {Array.from({ length: Math.ceil(roundMatches.length / 2) }, (_, pairIdx) => {
                      const topMatch = roundMatches[pairIdx * 2];
                      const bottomMatch = roundMatches[pairIdx * 2 + 1];
                      const activeFork =
                        topMatch?.state === "FINISHED" || bottomMatch?.state === "FINISHED";
                      return (
                        <div key={pairIdx} className="relative flex flex-1 flex-col justify-around gap-3 pr-7">
                          {topMatch && (
                            <MatchCard
                              match={topMatch}
                              tournament={tournament}
                              role={role}
                              onSelectMatch={onSelectMatch}
                            />
                          )}
                          {bottomMatch && (
                            <MatchCard
                              match={bottomMatch}
                              tournament={tournament}
                              role={role}
                              onSelectMatch={onSelectMatch}
                            />
                          )}
                          {/* Conector SVG en horquilla hacia la siguiente ronda */}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 28 100"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute right-0 top-[24%] h-[52%] w-7"
                          >
                            <path
                              d="M0 2 H14 V98 H0 M14 50 H28"
                              fill="none"
                              stroke={activeFork ? "var(--accent-esports)" : "var(--connector-inactive)"}
                              strokeWidth="2"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col justify-around gap-3">
                    {roundMatches.map((m) => (
                      <div
                        key={m.id}
                        className={`relative ${straightIntoNext ? "pr-7" : ""}`}
                      >
                        <MatchCard
                          match={m}
                          tournament={tournament}
                          role={role}
                          onSelectMatch={onSelectMatch}
                        />
                        {straightIntoNext && (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 28 10"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute right-0 top-1/2 h-2.5 w-7 -translate-y-1/2"
                          >
                            <line
                              x1="0"
                              y1="5"
                              x2="28"
                              y2="5"
                              stroke={m.state === "FINISHED" ? "var(--accent-esports)" : "var(--connector-inactive)"}
                              strokeWidth="2"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                )}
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
  const accent = DISCIPLINE_ACCENT_HEX[tournament.disciplineId];

  if (tournament.matches.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
        <Swords className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
        <h3 className="mt-3 font-display text-base font-bold text-[var(--text-primary)]">
          Fixture aún no generado
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Inscribe al menos {tournament.capacity.min} participantes, cierra inscripciones y
          genera el fixture desde el encabezado del torneo.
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
          accentColor={accent}
          matches={upper}
          tournament={tournament}
          role={role}
          onSelectMatch={onSelectMatch}
        />
        <BracketColumns
          title="Lower Bracket"
          accentColor="#F59E0B"
          matches={lower}
          tournament={tournament}
          role={role}
          onSelectMatch={onSelectMatch}
        />
        <BracketColumns
          title="Grand Final"
          accentColor="#38BDF8"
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
        accentColor={accent}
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
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]"
              >
                <h3
                  className="font-display text-sm font-black uppercase tracking-wider"
                  style={{ color: accent }}
                >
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
          accentColor="#38BDF8"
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
          <div className="badge-open flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <div>
              <p className="font-display text-sm font-bold">
                Formato Suizo — Rondas por Récord (W-L)
              </p>
              <p className="text-xs opacity-90">
                {allCurrentFinished
                  ? "Todos los encuentros actuales finalizaron. Puedes emparejar la siguiente ronda."
                  : "Finaliza todos los partidos de la ronda actual para emparejar la siguiente."}
              </p>
            </div>
            <button
              type="button"
              disabled={!allCurrentFinished}
              onClick={onGenerateSwissRound}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-esports)] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-40"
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
              className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <h3
                className="font-mono text-xs font-black uppercase tracking-wider tabular-nums"
                style={{ color: accent }}
              >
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

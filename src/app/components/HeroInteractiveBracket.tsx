"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, GitBranch, Radio, ShieldCheck } from "lucide-react";
import type { CrestIcon, CrestStyle } from "@/domain/entities/Participant";
import { TeamCrest } from "@/components/TeamCrest";

type DemoTab = "UPPER" | "LOWER" | "FINAL";

interface DemoTeam {
  seed: number;
  tag: string;
  name: string;
  primary: string;
  secondary: string;
  style: CrestStyle;
  icon: CrestIcon;
  score: number;
  winner?: boolean;
}

interface DemoMatchInfo {
  id: string;
  label: string;
  status: "FINISHED" | "LIVE" | "SCHEDULED";
  home: DemoTeam;
  away: DemoTeam;
  maps: string[];
}

const DEMO_MATCHES: Record<string, DemoMatchInfo> = {
  ub_sf1: {
    id: "ub_sf1",
    label: "Upper Semifinal 1 · Bo3",
    status: "FINISHED",
    home: { seed: 1, tag: "KRY", name: "Kryon Esports", primary: "#06B6D4", secondary: "#090D16", style: "hexagon", icon: "bolt", score: 2, winner: true },
    away: { seed: 4, tag: "AETH", name: "Aetheris", primary: "#8B5CF6", secondary: "#111827", style: "wing", icon: "dragon", score: 1 },
    maps: ["Haven 13-9", "Bind 10-13", "Sunset 13-7"],
  },
  ub_sf2: {
    id: "ub_sf2",
    label: "Upper Semifinal 2 · Bo3",
    status: "FINISHED",
    home: { seed: 2, tag: "NOVA", name: "Nova Strike", primary: "#FF6B2C", secondary: "#18181B", style: "hexagon", icon: "star", score: 2, winner: true },
    away: { seed: 3, tag: "VLK", name: "Valkyrie Gaming", primary: "#EC4899", secondary: "#1E1B4B", style: "wing", icon: "phoenix", score: 0 },
    maps: ["Lotus 13-8", "Abyss 13-10"],
  },
  ub_final: {
    id: "ub_final",
    label: "Upper Bracket Final · Bo3",
    status: "LIVE",
    home: { seed: 1, tag: "KRY", name: "Kryon Esports", primary: "#06B6D4", secondary: "#090D16", style: "hexagon", icon: "bolt", score: 1 },
    away: { seed: 2, tag: "NOVA", name: "Nova Strike", primary: "#FF6B2C", secondary: "#18181B", style: "hexagon", icon: "star", score: 1 },
    maps: ["Abyss 13-11", "Lotus 9-13", "Bind 11-10 (Live)"],
  },
  lb_r1: {
    id: "lb_r1",
    label: "Lower Semifinal · Bo3",
    status: "LIVE",
    home: { seed: 4, tag: "AETH", name: "Aetheris", primary: "#8B5CF6", secondary: "#111827", style: "wing", icon: "dragon", score: 1 },
    away: { seed: 3, tag: "VLK", name: "Valkyrie Gaming", primary: "#EC4899", secondary: "#1E1B4B", style: "wing", icon: "phoenix", score: 1 },
    maps: ["Bind 13-10", "Haven 8-13", "Ascent 9-9"],
  },
  gf: {
    id: "gf",
    label: "Grand Final · Bo5",
    status: "SCHEDULED",
    home: { seed: 1, tag: "KRY", name: "Ganador Upper", primary: "#06B6D4", secondary: "#090D16", style: "hexagon", icon: "bolt", score: 0 },
    away: { seed: 2, tag: "VLK", name: "Ganador Lower", primary: "#FF6B2C", secondary: "#18181B", style: "shield", icon: "phoenix", score: 0 },
    maps: ["Pendiente de definición"],
  },
};

function DemoNode({
  match,
  selected,
  onClick,
}: {
  match: DemoMatchInfo;
  selected: boolean;
  onClick: () => void;
}) {
  const isLive = match.status === "LIVE";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg border text-left transition ${
        selected
          ? "border-[var(--accent-esports)] bg-[var(--bg-elevated)] shadow-[0_0_16px_-4px_rgba(2,132,199,0.35)]"
          : isLive
            ? "border-[var(--accent-live)]/60 bg-[var(--bg-elevated)] shadow-[0_0_14px_-4px_rgba(5,150,105,0.25)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
      }`}
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-2.5 py-1 font-mono text-[10px]">
        <span className="text-[var(--text-secondary)]">{match.label.split("·")[0]}</span>
        {isLive ? (
          <span className="inline-flex items-center gap-1 font-bold text-[var(--accent-live)]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent-live)]" />
            EN VIVO
          </span>
        ) : match.status === "FINISHED" ? (
          <span className="font-bold text-[var(--accent-esports)]">OFICIAL</span>
        ) : (
          <span className="text-[var(--text-secondary)]">PRÓXIMO</span>
        )}
      </div>

      {[match.home, match.away].map((team, idx) => (
        <div
          key={idx}
          className={`flex items-center justify-between px-2.5 py-1.5 text-xs ${
            idx === 0 ? "border-b border-[var(--border-subtle)]" : ""
          }`}
          style={
            team.winner
              ? { backgroundColor: "var(--winner-row-bg)" }
              : undefined
          }
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-4 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              #{team.seed}
            </span>
            <TeamCrest
              tag={team.tag}
              primaryColor={team.primary}
              secondaryColor={team.secondary}
              crestStyle={team.style}
              crestIcon={team.icon}
              size={20}
            />
            <span
              className={`truncate font-semibold ${
                team.winner
                  ? "text-[var(--text-primary)]"
                  : match.status === "FINISHED"
                    ? "text-[var(--text-secondary)]"
                    : "text-[var(--text-primary)]"
              }`}
            >
              {team.name}
            </span>
          </div>
          <span
            className={`ml-2 min-w-6 rounded px-1.5 py-0.5 text-center font-mono text-xs font-bold tabular-nums ${
              team.winner
                ? "bg-[var(--accent-esports)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            }`}
          >
            {team.score}
          </span>
        </div>
      ))}
    </button>
  );
}

export function HeroInteractiveBracket() {
  const [tab, setTab] = useState<DemoTab>("UPPER");
  const [selectedId, setSelectedId] = useState<string>("ub_final");
  const activeMatch = DEMO_MATCHES[selectedId] ?? DEMO_MATCHES.ub_final!;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
      {/* Top Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-[var(--accent-esports)]" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            DOUBLE ELIMINATION ENGINE · LIVE DEMO
          </span>
        </div>
        <span className="badge-live inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold">
          <Radio className="h-3 w-3 animate-pulse" />
          State + Strategy Synced
        </span>
      </div>

      {/* Bracket Tabs */}
      <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-muted)] px-4">
        {(
          [
            { id: "UPPER", label: "Upper Bracket" },
            { id: "LOWER", label: "Lower Bracket" },
            { id: "FINAL", label: "Grand Final" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              if (item.id === "LOWER") setSelectedId("lb_r1");
              else if (item.id === "FINAL") setSelectedId("gf");
              else setSelectedId("ub_final");
            }}
            className={`relative px-3 py-2.5 text-xs font-bold transition ${
              tab === item.id
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {item.label}
            {tab === item.id && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#FF6B2C]" />
            )}
          </button>
        ))}
      </div>

      {/* Bracket Canvas */}
      <div className="p-4">
        {tab === "UPPER" && (
          <div className="grid items-center gap-3 sm:grid-cols-12">
            <div className="space-y-3 sm:col-span-5">
              <DemoNode
                match={DEMO_MATCHES.ub_sf1!}
                selected={selectedId === "ub_sf1"}
                onClick={() => setSelectedId("ub_sf1")}
              />
              <DemoNode
                match={DEMO_MATCHES.ub_sf2!}
                selected={selectedId === "ub_sf2"}
                onClick={() => setSelectedId("ub_sf2")}
              />
            </div>

            <div className="hidden h-36 items-center justify-center sm:col-span-2 sm:flex">
              <svg viewBox="0 0 64 140" className="h-full w-full" aria-hidden="true">
                <path
                  d="M0 32 H32 V108 H0 M32 70 H64"
                  fill="none"
                  stroke="var(--accent-esports)"
                  strokeWidth="2"
                />
              </svg>
            </div>

            <div className="sm:col-span-5">
              <DemoNode
                match={DEMO_MATCHES.ub_final!}
                selected={selectedId === "ub_final"}
                onClick={() => setSelectedId("ub_final")}
              />
              <p className="mt-2 font-mono text-[10px] text-[var(--text-secondary)]">
                Perdedor desciende a Lower Bracket Final
              </p>
            </div>
          </div>
        )}

        {tab === "LOWER" && (
          <div className="grid items-center gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <DemoNode
                match={DEMO_MATCHES.lb_r1!}
                selected={selectedId === "lb_r1"}
                onClick={() => setSelectedId("lb_r1")}
              />
            </div>
            <div className="hidden sm:col-span-1 sm:flex">
              <svg viewBox="0 0 40 20" className="w-full" aria-hidden="true">
                <line x1="0" y1="10" x2="40" y2="10" stroke="#FF6B2C" strokeWidth="2" />
              </svg>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs sm:col-span-5">
              <span className="block font-mono text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                Lower Final Slot
              </span>
              <p className="mt-1 font-semibold text-[var(--text-primary)]">
                Ganador vs Perdedor Upper Final
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Eliminación directa por cupo a Grand Final
              </p>
            </div>
          </div>
        )}

        {tab === "FINAL" && (
          <div className="mx-auto max-w-sm">
            <DemoNode
              match={DEMO_MATCHES.gf!}
              selected={selectedId === "gf"}
              onClick={() => setSelectedId("gf")}
            />
          </div>
        )}

        {/* Interactive Inspector Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
              <span>{activeMatch.label}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
              {activeMatch.maps.map((m, i) => (
                <span
                  key={i}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>

          <Link
            href="/torneos/trn_vct_masters_kickoff"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--accent-esports)] transition hover:border-[#FF6B2C] hover:bg-[#FF6B2C] hover:text-white"
          >
            Abrir en Vivo
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

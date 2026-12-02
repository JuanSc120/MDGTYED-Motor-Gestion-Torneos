"use client";

import React, { useId } from "react";
import type { DisciplineId, TournamentFormat } from "@/domain/entities/types";

export const DISCIPLINE_ACCENT_HEX: Record<DisciplineId, string> = {
  VALORANT: "#FF4655",
  LOL: "#C89B3C",
  CS2: "#DE9B35",
  EA_FC: "#16A34A",
  DOTA2: "#E03E2D",
  ROCKET_LEAGUE: "#0088FF",
  FOOTBALL: "#10B981",
  BASKETBALL: "#FF6B2C",
  VOLLEYBALL_SETS: "#0284C7",
  CUSTOM_ESPORT: "#8B5CF6",
};

export function MdgtyedBrandLogo({ size = 40 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="MDGTYED Competitive Hub"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={`mdg_bg_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1A202C" />
          <stop offset="100%" stopColor="#0B0E14" />
        </linearGradient>
        <linearGradient id={`mdg_acc_${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF6B2C" />
          <stop offset="100%" stopColor="#FFA066" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill={`url(#mdg_bg_${uid})`} stroke="#262F40" strokeWidth="2" />
      <path d="M13 18H21V46H13" fill="none" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M51 18H43V46H51" fill="none" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M24 17H40V28C40 33.5 36.2 38 32 38C27.8 38 24 33.5 24 28V17Z"
        fill={`url(#mdg_acc_${uid})`}
      />
      <path d="M32 38V45M25 46H39" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" />
      <polygon points="32,20.5 34.2,24.8 39,25.5 35.5,28.8 36.4,33.5 32,31.2 27.6,33.5 28.5,28.8 25,25.5 29.8,24.8" fill="#0B0E14" />
    </svg>
  );
}

/**
 * Full-color official-style vector emblems for all competitive games and traditional sports.
 */
export function DisciplineLogo({
  disciplineId,
  size = 40,
  className = "",
}: {
  disciplineId: DisciplineId;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const accent = DISCIPLINE_ACCENT_HEX[disciplineId];

  const renderInner = () => {
    switch (disciplineId) {
      case "VALORANT":
        return (
          <g>
            <defs>
              <linearGradient id={`val_${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1B121E" />
                <stop offset="100%" stopColor="#0D0A12" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill={`url(#val_${uid})`} />
            <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#FF4655" strokeOpacity="0.65" strokeWidth="2" />
            {/* Angular Valorant V emblem */}
            <path d="M12 17 L32.5 42.5 H22.5 L12 29.5 V17 Z" fill="#FF4655" />
            <path d="M52 17 V34 L39 49 H28.5 L52 17 Z" fill="#FF4655" />
            <path d="M12 17 L21 28 L12 29.5 Z" fill="#FF7B85" opacity="0.5" />
            <path d="M39 49 L45.5 41.5 H52 V34 L39 49 Z" fill="#CC2938" />
          </g>
        );
      case "LOL":
        return (
          <g>
            <defs>
              <linearGradient id={`lol_bg_${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#091C3A" />
                <stop offset="100%" stopColor="#040D1E" />
              </linearGradient>
              <linearGradient id={`lol_gold_${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F0E6D2" />
                <stop offset="45%" stopColor="#C89B3C" />
                <stop offset="100%" stopColor="#785A28" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill={`url(#lol_bg_${uid})`} />
            <circle cx="32" cy="32" r="24" fill="none" stroke={`url(#lol_gold_${uid})`} strokeWidth="2.8" />
            <circle cx="32" cy="32" r="19" fill="#091428" stroke="#0AC8B9" strokeWidth="1.5" strokeOpacity="0.85" />
            <path d="M19 16 L24.5 16 V42 L44.5 42 L42 48 H19.5 L21.5 43.5 V18.5 Z" fill={`url(#lol_gold_${uid})`} />
            <path d="M26 16 H32 V37 H46 L44.5 41 H26 V16 Z" fill="#0AC8B9" fillOpacity="0.25" />
            <polygon points="44,18 47,21 44,24 41,21" fill="#0AC8B9" />
          </g>
        );
      case "CS2":
        return (
          <g>
            <defs>
              <linearGradient id={`cs_${uid}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="52%" stopColor="#1E293B" />
                <stop offset="52%" stopColor="#DE9B35" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="#0F172A" />
            <rect x="4" y="4" width="56" height="56" rx="11" fill={`url(#cs_${uid})`} />
            <rect x="4" y="4" width="56" height="56" rx="11" fill="none" stroke="#F8FAFC" strokeOpacity="0.2" strokeWidth="1.5" />
            {/* Operator competitive silhouette */}
            <circle cx="30" cy="20" r="5" fill="#F8FAFC" />
            <path d="M21 48 L24 31 L18 29 L20 24 L31 26 L44 24 L44 28 L35 30 L39 48 H32 L30 37 L27 48 Z" fill="#F8FAFC" />
            <path d="M35 25 L50 22 V25 L35 28 Z" fill="#0F172A" />
          </g>
        );
      case "EA_FC":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#090D16" />
            <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#16A34A" strokeWidth="2.2" />
            {/* Modern triangular EA Sports FC prism */}
            <polygon points="10,46 32,12 54,46" fill="#16A34A" fillOpacity="0.22" stroke="#16A34A" strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="18,43 32,20 46,43" fill="#090D16" stroke="#22C55E" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M23 36 H33 L31 39 H26 V40.5 H31 L29.5 43 H23 Z" fill="#F8FAFC" />
            <path d="M40 36 L34.5 39.5 L40 43 H36.5 L32.5 40.5 V38.5 L36.5 36 Z" fill="#22C55E" />
          </g>
        );
      case "DOTA2":
        return (
          <g>
            <defs>
              <linearGradient id={`d2_${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E03E2D" />
                <stop offset="100%" stopColor="#8A1C14" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="#160B0C" />
            <rect x="11" y="11" width="42" height="42" rx="6" fill={`url(#d2_${uid})`} />
            {/* Iconic diagonal crimson river cut + corner ancients */}
            <path d="M16 48 L48 16" stroke="#160B0C" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M17 47 L47 17" stroke="#FCA5A5" strokeOpacity="0.35" strokeWidth="1.5" />
            <polygon points="17,17 29,24 23,30" fill="#F8FAFC" />
            <polygon points="47,47 35,40 41,34" fill="#F8FAFC" />
          </g>
        );
      case "ROCKET_LEAGUE":
        return (
          <g>
            <defs>
              <linearGradient id={`rl_${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0088FF" />
                <stop offset="100%" stopColor="#0245A3" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="#071529" />
            {/* Aerodynamic blue shield */}
            <path d="M32 7 L54 16 V32 C54 45 43 53 32 57 C21 53 10 45 10 32 V16 Z" fill={`url(#rl_${uid})`} stroke="#7DD3FC" strokeWidth="1.8" />
            {/* Battle-car + energy ball */}
            <path d="M16 39 C22 30 33 27 43 29 L48 35 L43 39 H16 Z" fill="#F8FAFC" />
            <path d="M23 33 L30 29 H38 L41 33 Z" fill="#0245A3" />
            <circle cx="23" cy="40" r="3.4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.5" />
            <circle cx="40" cy="40" r="3.4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.5" />
            <circle cx="46" cy="21" r="5" fill="#FF6B2C" stroke="#F8FAFC" strokeWidth="1.4" />
          </g>
        );
      case "FOOTBALL":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#071F17" />
            <circle cx="32" cy="31" r="24" fill="#10B981" fillOpacity="0.12" />
            {/* Laurel crown leaves */}
            <path d="M15 44 C10 36 10 24 17 17" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M49 44 C54 36 54 24 47 17" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M17 47 C22 51 27 52 32 52 C37 52 42 51 47 47" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
            {/* Detailed leather soccer ball with panels */}
            <circle cx="32" cy="30" r="15.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.8" />
            <polygon points="32,23 38.5,27.8 36,35.5 28,35.5 25.5,27.8" fill="#0F172A" />
            <path d="M32 23 V15 M38.5 27.8 L46 25 M36 35.5 L41 42 M28 35.5 L23 42 M25.5 27.8 L18 25" stroke="#0F172A" strokeWidth="1.8" />
            <polygon points="29,14.5 35,14.5 32,17" fill="#0F172A" />
          </g>
        );
      case "BASKETBALL":
        return (
          <g>
            <defs>
              <radialGradient id={`bb_${uid}`} cx="35%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#FB923C" />
                <stop offset="65%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#9A3412" />
              </radialGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="#1F1008" />
            <circle cx="32" cy="32" r="22" fill={`url(#bb_${uid})`} stroke="#431407" strokeWidth="2" />
            <path d="M10 32 H54 M32 10 V54" stroke="#1C0A03" strokeWidth="2.3" />
            <path d="M16.5 16.5 C24 24 24 40 16.5 47.5 M47.5 16.5 C40 24 40 40 47.5 47.5" fill="none" stroke="#1C0A03" strokeWidth="2.3" />
          </g>
        );
      case "VOLLEYBALL_SETS":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#0A1B2E" />
            <circle cx="32" cy="32" r="22" fill="#F8FAFC" stroke="#0284C7" strokeWidth="2" />
            {/* Tricolor blue / yellow / white volleyball panels */}
            <path d="M32 10 A22 22 0 0 1 51 21 C44 26 37 29 32 32 C35 23 35 16 32 10 Z" fill="#0284C7" />
            <path d="M12 41 A22 22 0 0 0 38 53 C34 45 32 38 32 32 C24 35 17 38 12 41 Z" fill="#FACC15" />
            <path d="M32 10 C36 18 36 27 32 32 M13 41 C22 39 29 35 32 32 M51 41 C43 37 37 34 32 32" fill="none" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M21 13 C26 20 28 26 27 34 M48 22 C44 29 39 33 33 35" fill="none" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#141026" />
            <polygon points="32,9 54,32 32,55 10,32" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2.4" />
            <polygon points="32,20 44,32 32,44 20,32" fill={accent} />
          </g>
        );
    }
  };

  return (
    <svg
      key={uid}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={`Logo ${disciplineId}`}
      className={`shrink-0 drop-shadow-sm ${className}`}
    >
      {renderInner()}
    </svg>
  );
}

/** Unique Tournament Trophy/Crest Emblems for featured tournaments */
export function TournamentEmblem({
  tournamentId,
  disciplineId,
  size = 44,
}: {
  tournamentId: string;
  disciplineId: DisciplineId;
  size?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const accent = DISCIPLINE_ACCENT_HEX[disciplineId];

  if (tournamentId.includes("vct") || tournamentId.includes("valorant")) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={`te_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF4655" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <polygon points="32,4 58,18 58,46 32,60 6,46 6,18" fill="#131720" stroke={`url(#te_${uid})`} strokeWidth="2.5" />
        <path d="M18 20L32 42L46 20H39L32 31L25 20H18Z" fill="#FF4655" />
        <polygon points="32,46 37,52 32,55 27,52" fill="#06B6D4" />
      </svg>
    );
  }

  if (tournamentId.includes("eafc") || tournamentId.includes("nocturna")) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <circle cx="32" cy="32" r="27" fill="#0B1914" stroke="#16A34A" strokeWidth="2.5" />
        <path d="M36 16A15 15 0 1 0 47 38A12 12 0 1 1 36 16Z" fill="#22C55E" />
        <polygon points="43,20 45,24 49,24.5 46,27 46.8,31 43,29 39.2,31 40,27 37,24.5 41,24" fill="#F8FAFC" />
      </svg>
    );
  }

  if (tournamentId.includes("relampago") || tournamentId.includes("sabana")) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <path d="M32 6L54 16V33C54 46 43 54 32 58C21 54 10 46 10 33V16L32 6Z" fill="#1A202C" stroke="#FF6B2C" strokeWidth="2.5" />
        <polygon points="36,14 21,34 31,34 27,50 44,29 33,29" fill="#FF6B2C" />
      </svg>
    );
  }

  if (tournamentId.includes("interfacultades") || tournamentId.includes("basket")) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
        <path d="M14 14H50L44 38L32 54L20 38L14 14Z" fill="#1A202C" stroke="#0284C7" strokeWidth="2.5" />
        <path d="M22 22H42M24 30H40" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="32" cy="14" r="4" fill="#FF6B2C" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <path d="M32 6L54 14V32C54 45 43 54 32 58C21 54 10 45 10 32V14L32 6Z" fill="#131720" stroke={accent} strokeWidth="2.5" />
      <path d="M23 19H41V29C41 34 37 38 32 38C27 38 23 34 23 29V19Z" fill={accent} />
      <path d="M32 38V46M25 47H39" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Theme-adaptive Geometric Vector Diagrams for Competition Formats Catalog */
export function FormatDiagramSvg({
  format,
}: {
  format: TournamentFormat | "LEADERBOARD";
}) {
  const nodeFill = "var(--bg-elevated)";
  const nodeStroke = "var(--border-strong)";
  const textFill = "var(--text-primary)";

  switch (format) {
    case "SINGLE_ELIMINATION":
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full" aria-hidden="true">
          <rect x="8" y="8" width="52" height="18" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <rect x="8" y="32" width="52" height="18" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <rect x="8" y="56" width="52" height="18" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <rect x="8" y="76" width="52" height="16" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <path d="M60 17H76V41H60 M76 29H92" fill="none" stroke="var(--accent-esports)" strokeWidth="2" />
          <path d="M60 65H76V84H60 M76 74H92" fill="none" stroke={nodeStroke} strokeWidth="2" />
          <rect x="92" y="20" width="52" height="18" rx="3" fill={nodeFill} stroke="var(--accent-esports)" />
          <rect x="92" y="65" width="52" height="18" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <path d="M144 29H162V74H144 M162 51H176" fill="none" stroke="#FF6B2C" strokeWidth="2" />
          <rect x="176" y="40" width="36" height="22" rx="4" fill="#FF6B2C" fillOpacity="0.2" stroke="#FF6B2C" />
          <circle cx="194" cy="51" r="5" fill="#FF6B2C" />
        </svg>
      );
    case "DOUBLE_ELIMINATION":
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full" aria-hidden="true">
          <text x="8" y="13" fill="var(--accent-esports)" fontSize="8" fontWeight="700">UPPER</text>
          <rect x="8" y="18" width="44" height="14" rx="3" fill={nodeFill} stroke="var(--accent-esports)" />
          <rect x="8" y="36" width="44" height="14" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <path d="M52 25H66V43H52 M66 34H82" fill="none" stroke="var(--accent-esports)" strokeWidth="1.8" />
          <rect x="82" y="26" width="46" height="16" rx="3" fill={nodeFill} stroke="var(--accent-esports)" />
          <text x="8" y="63" fill="#FF6B2C" fontSize="8" fontWeight="700">LOWER</text>
          <rect x="8" y="68" width="44" height="14" rx="3" fill={nodeFill} stroke="#FF6B2C" strokeOpacity="0.7" />
          <rect x="82" y="68" width="46" height="14" rx="3" fill={nodeFill} stroke={nodeStroke} />
          <path d="M52 75H82 M105 42V68" fill="none" stroke={nodeStroke} strokeDasharray="3 2" strokeWidth="1.5" />
          <path d="M128 34H152V75H128 M152 54H168" fill="none" stroke="#FF6B2C" strokeWidth="2" />
          <rect x="168" y="42" width="44" height="24" rx="4" fill="#FF6B2C" fillOpacity="0.2" stroke="#FF6B2C" />
          <text x="190" y="57" textAnchor="middle" fill={textFill} fontSize="8" fontWeight="800">GF</text>
        </svg>
      );
    case "ROUND_ROBIN":
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full" aria-hidden="true">
          <circle cx="62" cy="48" r="32" fill="none" stroke={nodeStroke} strokeWidth="1.5" />
          <line x1="62" y1="16" x2="62" y2="80" stroke="#10B981" strokeWidth="1.5" strokeOpacity="0.65" />
          <line x1="30" y1="48" x2="94" y2="48" stroke="var(--accent-esports)" strokeWidth="1.5" strokeOpacity="0.65" />
          <line x1="39" y1="25" x2="85" y2="71" stroke="#FF6B2C" strokeWidth="1.5" strokeOpacity="0.65" />
          <line x1="85" y1="25" x2="39" y2="71" stroke={nodeStroke} strokeWidth="1.5" />
          <circle cx="62" cy="16" r="6" fill="#10B981" />
          <circle cx="94" cy="48" r="6" fill="var(--accent-esports)" />
          <circle cx="62" cy="80" r="6" fill="#FF6B2C" />
          <circle cx="30" cy="48" r="6" fill="var(--text-primary)" />
          <rect x="116" y="18" width="94" height="60" rx="5" fill={nodeFill} stroke={nodeStroke} />
          <line x1="116" y1="34" x2="210" y2="34" stroke={nodeStroke} />
          <line x1="116" y1="49" x2="210" y2="49" stroke={nodeStroke} />
          <line x1="116" y1="64" x2="210" y2="64" stroke={nodeStroke} />
          <rect x="124" y="23" width="38" height="6" rx="2" fill="#10B981" />
          <rect x="182" y="23" width="18" height="6" rx="2" fill="var(--accent-esports)" />
          <rect x="124" y="39" width="44" height="5" rx="2" fill="#94A3B8" opacity="0.6" />
          <rect x="124" y="54" width="34" height="5" rx="2" fill="#94A3B8" opacity="0.45" />
        </svg>
      );
    case "SWISS_STAGE":
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full" aria-hidden="true">
          <rect x="10" y="14" width="54" height="22" rx="4" fill="#10B981" fillOpacity="0.16" stroke="#10B981" />
          <text x="37" y="28" textAnchor="middle" fill="#059669" fontSize="9" fontWeight="800">2 - 0</text>
          <rect x="10" y="42" width="54" height="22" rx="4" fill="var(--accent-esports)" fillOpacity="0.15" stroke="var(--accent-esports)" />
          <text x="37" y="56" textAnchor="middle" fill="var(--accent-esports)" fontSize="9" fontWeight="800">1 - 1</text>
          <rect x="10" y="70" width="54" height="18" rx="4" fill="#EF4444" fillOpacity="0.15" stroke="#EF4444" />
          <text x="37" y="82" textAnchor="middle" fill="#EF4444" fontSize="8" fontWeight="800">0 - 2</text>
          <path d="M64 25H92 M64 53H92 M64 79H92" stroke={nodeStroke} strokeWidth="2" />
          <rect x="92" y="14" width="118" height="22" rx="4" fill={nodeFill} stroke="#10B981" />
          <text x="151" y="28" textAnchor="middle" fill={textFill} fontSize="8" fontWeight="700">AVANZA A PLAYOFFS (3-0)</text>
          <rect x="92" y="42" width="118" height="22" rx="4" fill={nodeFill} stroke="var(--accent-esports)" />
          <text x="151" y="56" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontWeight="700">RONDA DECISIVA (2-1)</text>
          <rect x="92" y="70" width="118" height="18" rx="4" fill={nodeFill} stroke={nodeStroke} />
        </svg>
      );
    case "GROUPS_PLAYOFFS":
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full" aria-hidden="true">
          <rect x="8" y="10" width="76" height="34" rx="4" fill={nodeFill} stroke="#10B981" />
          <text x="16" y="23" fill="#059669" fontSize="8" fontWeight="800">GRUPO A</text>
          <rect x="16" y="28" width="58" height="4" rx="2" fill="var(--accent-esports)" />
          <rect x="16" y="35" width="44" height="4" rx="2" fill="#94A3B8" opacity="0.5" />
          <rect x="8" y="52" width="76" height="34" rx="4" fill={nodeFill} stroke="var(--accent-esports)" />
          <text x="16" y="65" fill="var(--accent-esports)" fontSize="8" fontWeight="800">GRUPO B</text>
          <rect x="16" y="70" width="58" height="4" rx="2" fill="#10B981" />
          <rect x="16" y="77" width="44" height="4" rx="2" fill="#94A3B8" opacity="0.5" />
          <path d="M84 27H112V44H132 M84 69H112V52H132" fill="none" stroke="var(--accent-esports)" strokeWidth="2" />
          <rect x="132" y="34" width="80" height="28" rx="4" fill="#FF6B2C" fillOpacity="0.16" stroke="#FF6B2C" />
          <text x="172" y="51" textAnchor="middle" fill={textFill} fontSize="9" fontWeight="800">PLAYOFFS</text>
        </svg>
      );
    case "LEADERBOARD":
    default:
      return (
        <svg viewBox="0 0 220 96" className="h-24 w-full" aria-hidden="true">
          <rect x="16" y="52" width="38" height="32" rx="4" fill={nodeFill} stroke={nodeStroke} />
          <rect x="64" y="24" width="42" height="60" rx="4" fill="#FF6B2C" fillOpacity="0.2" stroke="#FF6B2C" />
          <rect x="116" y="42" width="38" height="42" rx="4" fill={nodeFill} stroke="var(--accent-esports)" />
          <text x="85" y="46" textAnchor="middle" fill="#FF6B2C" fontSize="14" fontWeight="900">1</text>
          <text x="35" y="70" textAnchor="middle" fill={textFill} fontSize="11" fontWeight="800">2</text>
          <text x="135" y="64" textAnchor="middle" fill="var(--accent-esports)" fontSize="11" fontWeight="800">3</text>
          <polyline points="164,74 176,56 188,60 204,26" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="204" cy="26" r="4" fill="#10B981" />
        </svg>
      );
  }
}

/** Clean Theme-Adaptive Partner Strip */
export function PartnerLogosStrip() {
  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-7 shadow-[var(--shadow-card)]">
      <p className="mb-6 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--text-secondary)]">
        TECNOLOGÍA DE BROADCAST CONFIADA POR LIGAS Y ORGANIZADORES
      </p>
      <div className="grid grid-cols-2 items-center justify-items-center gap-6 sm:grid-cols-4">
        <div className="flex items-center gap-2.5 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <polygon points="16,2 29,9 29,23 16,30 3,23 3,9" stroke="currentColor" strokeWidth="2" />
            <polygon points="16,8 23,16 16,24 9,16" fill="currentColor" />
          </svg>
          <span className="font-display text-sm font-bold uppercase tracking-wider">
            HyperCore Gear
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path d="M4 24L13 8L19 18L23 12L28 24H4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="23" cy="7" r="2.2" fill="currentColor" />
          </svg>
          <span className="font-display text-sm font-bold uppercase tracking-wider">
            Andina Fiber
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect x="4" y="6" width="24" height="20" rx="4" stroke="currentColor" strokeWidth="2" />
            <path d="M10 21L16 10L22 21M12.5 17H19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="font-display text-sm font-bold uppercase tracking-wider">
            ArenaPro
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="2" />
            <polyline points="7,16 12,16 15,9 18,23 21,16 25,16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-display text-sm font-bold uppercase tracking-wider">
            PulseDrink
          </span>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useId, useState } from "react";
import type { CrestIcon, CrestStyle } from "@/domain/entities/Participant";

export const CREST_ICON_OPTIONS: Array<{
  id: CrestIcon;
  label: string;
}> = [
  { id: "phoenix", label: "Fénix" },
  { id: "wolf", label: "Lobo" },
  { id: "dragon", label: "Dragón" },
  { id: "crown", label: "Corona Real" },
  { id: "bolt", label: "Rayo" },
  { id: "star", label: "Estrella" },
  { id: "eagle", label: "Águila" },
  { id: "skull", label: "Calavera" },
  { id: "tiger", label: "Tigre" },
  { id: "classic", label: "Escudo" },
  { id: "trident", label: "Tridente" },
  { id: "lion", label: "León" },
];

export interface TeamClubPreset {
  name: string;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
  crestIcon: CrestIcon;
  players: string[];
}

export const CLUB_CREST_PRESETS: Record<string, TeamClubPreset> = {
  SAB: { name: "Atlético Sabana FC", tag: "SAB", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", crestIcon: "lion", players: ["Camilo Pardo", "Mateo Díaz", "Juan Torres"] },
  RCAP: { name: "Real Capital", tag: "RCAP", primaryColor: "#F59E0B", secondaryColor: "#1E293B", crestStyle: "crest", crestIcon: "crown", players: ["Andrés Pérez", "Julián Vega", "Tomás Gil"] },
  MON: { name: "Deportivo Monserrate", tag: "MON", primaryColor: "#06B6D4", secondaryColor: "#0F172A", crestStyle: "shield", crestIcon: "eagle", players: ["Luis Mora", "Sofía Gómez", "Daniel Cruz"] },
  BOG: { name: "Bogotá United", tag: "BOG", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "crest", crestIcon: "classic", players: ["Camila Rojas", "David León", "Nicolás Paz"] },
  AND: { name: "Andes Sporting", tag: "AND", primaryColor: "#3B82F6", secondaryColor: "#0B1120", crestStyle: "shield", crestIcon: "phoenix", players: ["Sebastián Cano", "Gabriel Ortiz", "Felipe Reyes"] },
  EST: { name: "Estrella del Norte", tag: "EST", primaryColor: "#A855F7", secondaryColor: "#1E1B4B", crestStyle: "crest", crestIcon: "star", players: ["Paula Méndez", "Esteban Lara", "Simón Vargas"] },
  ING: { name: "Ingeniería FC", tag: "ING", primaryColor: "#10B981", secondaryColor: "#052E16", crestStyle: "shield", crestIcon: "trident", players: ["Carlos Ruiz", "Mateo Díaz", "Juan Torres"] },
  ARQ: { name: "Arquitectura SC", tag: "ARQ", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "crest", crestIcon: "crown", players: ["Luis Mora", "Sofía Gómez", "Daniel Cruz"] },
  KRY: { name: "Kryon Esports", tag: "KRY", primaryColor: "#06B6D4", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "bolt", players: ["KRY_Vex", "KRY_Ray", "KRY_Zed", "KRY_Nox", "KRY_Kai"] },
  VLK: { name: "Valkyrie Gaming", tag: "VLK", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "wing", crestIcon: "phoenix", players: ["VLK_Freya", "VLK_Sova", "VLK_Astra", "VLK_Nyx", "VLK_Echo"] },
  NOVA: { name: "Nova Strike", tag: "NOVA", primaryColor: "#FF6B2C", secondaryColor: "#18181B", crestStyle: "hexagon", crestIcon: "star", players: ["NOVA_Blaze", "NOVA_Spark", "NOVA_Zen", "NOVA_Volt", "NOVA_Flux"] },
  AETH: { name: "Aetheris", tag: "AETH", primaryColor: "#8B5CF6", secondaryColor: "#111827", crestStyle: "wing", crestIcon: "dragon", players: ["AETH_Chrono", "AETH_Mist", "AETH_Orion", "AETH_Rift", "AETH_Sol"] },
  OBS: { name: "Obsidian Five", tag: "OBS", primaryColor: "#F43F5E", secondaryColor: "#090D16", crestStyle: "hexagon", crestIcon: "skull", players: ["OBS_Blade", "OBS_Kage", "OBS_Jett", "OBS_Omen", "OBS_Raze"] },
  APEX: { name: "Apex LATAM", tag: "APEX", primaryColor: "#F97316", secondaryColor: "#1C1917", crestStyle: "wing", crestIcon: "wolf", players: ["APEX_Toro", "APEX_Condor", "APEX_Jaguar", "APEX_Puma", "APEX_Lobo"] },
  LEV: { name: "Leviatán", tag: "LEV", primaryColor: "#0EA5E9", secondaryColor: "#0F172A", crestStyle: "wing", crestIcon: "dragon", players: ["aspas", "kiNgg", "Mazino", "tex", "C0M"] },
  KRU: { name: "KRÜ Esports", tag: "KRU", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "hexagon", crestIcon: "bolt", players: ["keznit", "Melser", "Shyy", "heat", "mta"] },
  SEN: { name: "Sentinels", tag: "SEN", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "shield", crestIcon: "tiger", players: ["TenZ", "zekken", "johnqt", "Sacy", "Zellsis"] },
  LOUD: { name: "LOUD", tag: "LOUD", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "hexagon", crestIcon: "tiger", players: ["Less", "Saadhak", "cauanzin", "tuyz", "pANcada"] },
};

export function renderInsigniaGlyph(icon: CrestIcon, strokeColor = "#F8FAFC"): React.ReactNode {
  switch (icon) {
    case "phoenix":
      return (
        <g>
          <path d="M32 14 C27 19 26 24 32 30 C38 24 37 19 32 14 Z" fill={strokeColor} />
          <path d="M16 19 C20 26 24 30 30 33 C23 32 18 29 14 25 Z" fill={strokeColor} opacity="0.92" />
          <path d="M48 19 C44 26 40 30 34 33 C41 32 46 29 50 25 Z" fill={strokeColor} opacity="0.92" />
          <path d="M27 33 L32 42 L37 33 L32 36 Z" fill="#FACC15" />
        </g>
      );
    case "wolf":
      return (
        <g>
          <polygon points="21,15 26,23 32,20 38,23 43,15 45,28 38,39 32,42 26,39 19,28" fill={strokeColor} />
          <polygon points="26,27 29,29 25,30" fill="#0B0E14" />
          <polygon points="38,27 35,29 39,30" fill="#0B0E14" />
          <polygon points="30,34 34,34 32,38" fill="#0B0E14" />
        </g>
      );
    case "dragon":
      return (
        <g>
          <path d="M21 16 L28 21 L35 14 L42 22 L46 18 L43 29 L35 38 L24 39 L20 31 L27 28 L20 23 Z" fill={strokeColor} />
          <polygon points="29,25 34,26 31,29" fill="#FF6B2C" />
          <path d="M24 38 L32 43 L40 36" fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case "crown":
      return (
        <g>
          <path d="M16 36 L14 21 L24 27 L32 16 L40 27 L50 21 L48 36 Z" fill="#FACC15" />
          <rect x="17" y="38" width="30" height="4" rx="1.5" fill={strokeColor} />
          <circle cx="32" cy="14" r="2.2" fill={strokeColor} />
          <circle cx="14" cy="19" r="2" fill={strokeColor} />
          <circle cx="50" cy="19" r="2" fill={strokeColor} />
        </g>
      );
    case "bolt":
      return (
        <polygon points="36,13 21,31 30,31 26,44 43,25 34,25" fill="#FACC15" stroke={strokeColor} strokeWidth="1.2" strokeLinejoin="round" />
      );
    case "star":
      return (
        <g>
          <polygon points="32,14 36.2,23.2 46.2,24.4 38.8,31.2 40.8,41 32,36 23.2,41 25.2,31.2 17.8,24.4 27.8,23.2" fill={strokeColor} />
          <polygon points="32,20 34,25 39,25.6 35.4,29 36.3,34 32,31.4 27.7,34 28.6,29 25,25.6 30,25" fill="#FACC15" />
        </g>
      );
    case "eagle":
      return (
        <g>
          <path d="M14 20 L27 24 L32 15 L37 24 L50 20 L43 32 L35 34 L32 42 L29 34 L21 32 Z" fill={strokeColor} />
          <polygon points="30,22 36,24 32,27" fill="#F59E0B" />
        </g>
      );
    case "skull":
      return (
        <g>
          <path d="M21 26 C21 19 26 15 32 15 C38 15 43 19 43 26 C43 30 41 33 38 35 V40 H26 V35 C23 33 21 30 21 26 Z" fill={strokeColor} />
          <circle cx="27.5" cy="26.5" r="2.7" fill="#0B0E14" />
          <circle cx="36.5" cy="26.5" r="2.7" fill="#0B0E14" />
          <polygon points="32,29 30.5,33 33.5,33" fill="#0B0E14" />
          <path d="M29 37 V40 M32 37 V40 M35 37 V40" stroke="#0B0E14" strokeWidth="1.5" />
        </g>
      );
    case "tiger":
      return (
        <g>
          <polygon points="19,17 25,21 32,19 39,21 45,17 44,31 39,39 32,42 25,39 20,31" fill={strokeColor} />
          <path d="M22 25 L27 27 M42 25 L37 27 M29 19 V24 M35 19 V24" stroke="#0B0E14" strokeWidth="2" strokeLinecap="round" />
          <polygon points="29,33 35,33 32,37" fill="#FF6B2C" />
        </g>
      );
    case "trident":
      return (
        <g>
          <path d="M32 14 V42 M22 18 V27 C22 30 26 32 32 32 C38 32 42 30 42 27 V18" fill="none" stroke={strokeColor} strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="32,12 29,18 35,18" fill="#06B6D4" />
          <polygon points="22,14 19.5,19 24.5,19" fill={strokeColor} />
          <polygon points="42,14 39.5,19 44.5,19" fill={strokeColor} />
        </g>
      );
    case "lion":
      return (
        <g>
          <polygon points="32,13 39,17 45,23 43,32 38,39 32,42 26,39 21,32 19,23 25,17" fill="#F59E0B" />
          <circle cx="32" cy="28" r="8" fill={strokeColor} />
          <circle cx="29" cy="26.5" r="1.5" fill="#0B0E14" />
          <circle cx="35" cy="26.5" r="1.5" fill="#0B0E14" />
          <polygon points="30,30 34,30 32,33" fill="#0B0E14" />
        </g>
      );
    case "classic":
    default:
      return (
        <g>
          <path d="M22 17 H42 V29 C42 36 32 41 32 41 C32 41 22 36 22 29 Z" fill={strokeColor} />
          <path d="M32 17 V41 M22 27 H42" stroke="#0B0E14" strokeWidth="2.2" />
        </g>
      );
  }
}

function resolveCrestIcon(
  tag: string,
  crestStyle: CrestStyle,
  crestIcon?: CrestIcon
): CrestIcon {
  if (crestIcon) return crestIcon;
  const preset = CLUB_CREST_PRESETS[tag.toUpperCase()];
  if (preset) return preset.crestIcon;
  switch (crestStyle) {
    case "wing":
      return "phoenix";
    case "hexagon":
      return "bolt";
    case "crest":
      return "crown";
    default:
      return "classic";
  }
}

interface TeamCrestProps {
  tag: string;
  name?: string;
  primaryColor?: string;
  secondaryColor?: string;
  crestStyle?: CrestStyle;
  crestIcon?: CrestIcon;
  customLogoUrl?: string;
  size?: number;
  className?: string;
}

export function TeamCrest({
  tag,
  primaryColor = "#FF6B2C",
  secondaryColor = "#0B0E14",
  crestStyle = "shield",
  crestIcon,
  customLogoUrl,
  size = 36,
  className = "",
}: TeamCrestProps) {
  const uid = useId().replace(/:/g, "");
  const [imgFailed, setImgFailed] = useState(false);
  const gradId = `crest_grad_${uid}`;
  const clipId = `crest_clip_${uid}`;
  const cleanTag = (tag || "TM").toUpperCase().slice(0, 4);
  const resolvedIcon = resolveCrestIcon(cleanTag, crestStyle, crestIcon);

  if (customLogoUrl && !imgFailed) {
    return (
      <div
        style={{ width: size, height: size, borderColor: primaryColor }}
        className={`relative shrink-0 overflow-hidden rounded-xl border-2 bg-[#0B0E14] shadow-sm ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={customLogoUrl}
          alt={`Escudo ${cleanTag}`}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const outlinePath = (() => {
    switch (crestStyle) {
      case "hexagon":
        return "M32 4 L56 18 L56 46 L32 60 L8 46 L8 18 Z";
      case "wing":
        return "M7 14 L23 10 L32 5 L41 10 L57 14 L50 40 L32 59 L14 40 Z";
      case "crest":
        return "M11 9 H53 V33 C53 47 32 59 32 59 C32 59 11 47 11 33 Z";
      case "shield":
      default:
        return "M32 5 L54 13 V31 C54 45 43 54 32 59 C21 54 10 45 10 31 V13 Z";
    }
  })();

  const tagFontSize = cleanTag.length >= 4 ? 7.2 : 8.2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={`Escudo ${cleanTag}`}
      className={`shrink-0 drop-shadow-xs ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryColor} stopOpacity="0.98" />
          <stop offset="100%" stopColor={secondaryColor} stopOpacity="1" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d={outlinePath} />
        </clipPath>
      </defs>

      <path
        d={outlinePath}
        fill={`url(#${gradId})`}
        stroke={primaryColor}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Diagonal glossy split & shield interior */}
      <g clipPath={`url(#${clipId})`}>
        <polygon points="32,4 58,4 58,60 32,60" fill="#000000" fillOpacity="0.16" />
        <circle cx="32" cy="28" r="19" fill="#0B0E14" fillOpacity="0.34" />
        {renderInsigniaGlyph(resolvedIcon, "#F8FAFC")}
        {/* Compact monogram badge at bottom */}
        <rect x="14" y="45.5" width="36" height="11" rx="3" fill="#0B0E14" fillOpacity="0.88" />
        <text
          x="32"
          y="53.5"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize={tagFontSize}
          fontWeight="800"
          fontFamily="var(--font-mono), monospace"
          letterSpacing="0.5"
        >
          {cleanTag}
        </text>
      </g>

      <path
        d={outlinePath}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="1.2"
        transform="translate(3.2, 3.2) scale(0.9)"
      />
    </svg>
  );
}

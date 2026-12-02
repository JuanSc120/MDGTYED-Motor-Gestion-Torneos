"use client";

import React, { useState } from "react";
import type { DisciplineId } from "@/domain/entities/types";
import { DISCIPLINE_ACCENT_HEX } from "./BrandLogos";

export const DISCIPLINE_PHOTO_MAP: Record<DisciplineId, { src: string; alt: string }> = {
  FOOTBALL: {
    src: "/images/disciplines/football.jpg",
    alt: "Estadio de fútbol profesional iluminado de noche",
  },
  BASKETBALL: {
    src: "/images/disciplines/basketball.jpg",
    alt: "Arena indoor de baloncesto con cancha iluminada",
  },
  VOLLEYBALL_SETS: {
    src: "/images/disciplines/volleyball.jpg",
    alt: "Coliseo de voleibol competitivo durante remate en red",
  },
  VALORANT: {
    src: "/images/disciplines/valorant.jpg",
    alt: "Escenario competitivo LAN de Valorant con iluminación neón",
  },
  LOL: {
    src: "/images/disciplines/lol.jpg",
    alt: "Arena internacional de League of Legends con pantallas LED",
  },
  CS2: {
    src: "/images/disciplines/cs2.jpg",
    alt: "Cabinas de torneo Major de Counter-Strike 2",
  },
  EA_FC: {
    src: "/images/disciplines/eafc.jpg",
    alt: "Estudio competitivo de EA Sports FC con monitores duales",
  },
  DOTA2: {
    src: "/images/disciplines/dota2.jpg",
    alt: "Estadio principal de Dota 2 con cabinas centrales iluminadas",
  },
  ROCKET_LEAGUE: {
    src: "/images/disciplines/rocketleague.jpg",
    alt: "Estadio futurista de Rocket League con autos propulsados",
  },
  CUSTOM_ESPORT: {
    src: "/images/disciplines/valorant.jpg",
    alt: "Arena competitiva de esports",
  },
};

interface DisciplineBackdropProps {
  disciplineId: DisciplineId;
  alt?: string;
  priority?: boolean;
  hoverZoom?: boolean;
  overlayClassName?: string;
  className?: string;
}

/**
 * Renders real sports/esports action photography with a controlled readability gradient
 * and automatic SVG/Canvas fallback if the image fails to load.
 */
export function DisciplineBackdrop({
  disciplineId,
  alt,
  priority = false,
  hoverZoom = false,
  overlayClassName = "bg-gradient-to-t from-black/85 via-black/45 to-black/20",
  className = "",
}: DisciplineBackdropProps) {
  const [failed, setFailed] = useState(false);
  const meta = DISCIPLINE_PHOTO_MAP[disciplineId] ?? DISCIPLINE_PHOTO_MAP.VALORANT;
  const accent = DISCIPLINE_ACCENT_HEX[disciplineId] ?? "#FF6B2C";

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden bg-[#0B0E14] ${className}`}>
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={meta.src}
          alt={alt ?? meta.alt}
          fetchPriority={priority ? "high" : undefined}
          loading={priority ? undefined : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover object-center ${
            hoverZoom ? "transition-transform duration-500 ease-out group-hover:scale-105" : ""
          }`}
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`fb_${disciplineId}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0B0E14" />
              <stop offset="55%" stopColor={accent} stopOpacity="0.35" />
              <stop offset="100%" stopColor="#131720" />
            </linearGradient>
          </defs>
          <rect width="800" height="450" fill={`url(#fb_${disciplineId})`} />
          <path d="M0 320 L800 180" stroke={accent} strokeOpacity="0.25" strokeWidth="2" />
          <circle cx="620" cy="140" r="140" fill={accent} fillOpacity="0.14" />
        </svg>
      )}
      <div className={`absolute inset-0 ${overlayClassName}`} />
    </div>
  );
}

"use client";

import React from "react";
import { DisciplineId } from "@/domain/entities/types";

export const DISCIPLINE_ACCENT_HEX: Record<DisciplineId, string> = {
  VALORANT: "#FF4655",
  LOL: "#C89B3C",
  CS2: "#DE9B35",
  EA_FC: "#00E575",
  DOTA2: "#E34234",
  ROCKET_LEAGUE: "#0088FF",
  FOOTBALL: "#10B981",
  BASKETBALL: "#F97316",
  VOLLEYBALL_SETS: "#38BDF8",
  CUSTOM_ESPORT: "#8B5CF6",
};

interface DisciplineLogoProps {
  disciplineId: DisciplineId;
  size?: number;
  className?: string;
}

export function DisciplineLogo({
  disciplineId,
  size = 36,
  className = "",
}: DisciplineLogoProps) {
  const accent = DISCIPLINE_ACCENT_HEX[disciplineId];

  const renderMark = () => {
    switch (disciplineId) {
      case "VALORANT":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#18121B" />
            <rect
              x="2"
              y="2"
              width="60"
              height="60"
              rx="12"
              fill="none"
              stroke="#FF4655"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            <path
              d="M14 19L30 41H22L14 29V19Z"
              fill="#FF4655"
            />
            <path
              d="M50 19V33L38 47H29L50 19Z"
              fill="#FF4655"
            />
            <path d="M23 47H30L25 41H19L23 47Z" fill="#ECE8E1" opacity="0.85" />
          </g>
        );
      case "LOL":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#0A1428" />
            <circle
              cx="32"
              cy="32"
              r="22"
              fill="none"
              stroke="#C89B3C"
              strokeWidth="2.5"
            />
            <circle
              cx="32"
              cy="32"
              r="17"
              fill="none"
              stroke="#0AC8B9"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <path
              d="M25 17H33V41H44L41 47H23V43L25 40V17Z"
              fill="#C89B3C"
            />
            <path d="M21 17H26V21L21 20V17Z" fill="#F0E6D2" />
          </g>
        );
      case "CS2":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#161412" />
            <rect
              x="2"
              y="2"
              width="60"
              height="60"
              rx="12"
              fill="none"
              stroke="#DE9B35"
              strokeOpacity="0.5"
              strokeWidth="2"
            />
            <circle cx="32" cy="32" r="18" fill="none" stroke="#DE9B35" strokeWidth="2.5" />
            <path d="M32 10V20M32 44V54M10 32H20M44 32H54" stroke="#DE9B35" strokeWidth="3" strokeLinecap="round" />
            <circle cx="32" cy="32" r="4" fill="#F5E6CA" />
            <path d="M23 23L27 27M41 41L37 37" stroke="#DE9B35" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case "EA_FC":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#0B1914" />
            <polygon
              points="32,10 52,21 52,43 32,54 12,43 12,21"
              fill="#00E575"
              fillOpacity="0.14"
              stroke="#00E575"
              strokeWidth="2.5"
            />
            <path
              d="M20 25H35L32 30H24V33H31L29 37H24V42H19V25H20Z"
              fill="#FFFFFF"
            />
            <path
              d="M46 25L36 33.5L46 42H39L32 35.5V31.5L39 25H46Z"
              fill="#00E575"
            />
          </g>
        );
      case "DOTA2":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#1B1011" />
            <rect
              x="14"
              y="14"
              width="36"
              height="36"
              rx="6"
              fill="#E34234"
              fillOpacity="0.18"
              stroke="#E34234"
              strokeWidth="2.5"
            />
            <path d="M18 46L46 18" stroke="#E34234" strokeWidth="6" strokeLinecap="round" />
            <path d="M19 20L27 26L21 28L19 20Z" fill="#E34234" />
            <path d="M45 44L37 38L43 36L45 44Z" fill="#E34234" />
          </g>
        );
      case "ROCKET_LEAGUE":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#0A1628" />
            <path
              d="M32 10L51 18V33C51 44 42 52 32 55C22 52 13 44 13 33V18L32 10Z"
              fill="#0088FF"
              fillOpacity="0.2"
              stroke="#0088FF"
              strokeWidth="2.5"
            />
            <path
              d="M20 38C25 27 36 22 46 23C42 32 35 39 23 41L20 38Z"
              fill="#38BDF8"
            />
            <circle cx="24" cy="40" r="3.5" fill="#FFFFFF" />
            <circle cx="38" cy="34" r="3.5" fill="#FFFFFF" />
          </g>
        );
      case "FOOTBALL":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#091C16" />
            <circle
              cx="32"
              cy="32"
              r="21"
              fill="#10B981"
              fillOpacity="0.14"
              stroke="#10B981"
              strokeWidth="2.5"
            />
            <polygon points="32,22 41,29 37,39 27,39 23,29" fill="#10B981" />
            <path
              d="M32 22V12M41 29L51 25M37 39L44 48M27 39L20 48M23 29L13 25"
              stroke="#A7F3D0"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );
      case "BASKETBALL":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#1F120A" />
            <circle
              cx="32"
              cy="32"
              r="21"
              fill="#F97316"
              fillOpacity="0.2"
              stroke="#F97316"
              strokeWidth="2.5"
            />
            <path d="M11 32H53M32 11V53" stroke="#F97316" strokeWidth="2.2" />
            <path
              d="M17 17C23 24 23 40 17 47M47 17C41 24 41 40 47 47"
              fill="none"
              stroke="#FDBA74"
              strokeWidth="2.2"
            />
          </g>
        );
      case "VOLLEYBALL_SETS":
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#0A1926" />
            <circle
              cx="32"
              cy="32"
              r="21"
              fill="#38BDF8"
              fillOpacity="0.16"
              stroke="#38BDF8"
              strokeWidth="2.5"
            />
            <path
              d="M32 11C38 20 38 30 32 32M14 42C24 41 31 35 32 32M50 42C41 36 35 33 32 32"
              fill="none"
              stroke="#7DD3FC"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M20 15C26 22 28 29 25 36M44 15C44 25 40 31 35 34M21 48C30 45 38 45 45 48"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        );
      case "CUSTOM_ESPORT":
      default:
        return (
          <g>
            <rect width="64" height="64" rx="14" fill="#151026" />
            <polygon
              points="32,10 53,32 32,54 11,32"
              fill={accent}
              fillOpacity="0.2"
              stroke={accent}
              strokeWidth="2.5"
            />
            <polygon points="32,21 43,32 32,43 21,32" fill={accent} />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={`Emblema de ${disciplineId}`}
      className={`shrink-0 ${className}`}
    >
      {renderMark()}
    </svg>
  );
}

"use client";

import React, { useId } from "react";
import type { CrestStyle } from "@/domain/entities/Participant";

interface TeamCrestProps {
  tag: string;
  primaryColor?: string;
  secondaryColor?: string;
  crestStyle?: CrestStyle;
  size?: number;
  className?: string;
}

export function TeamCrest({
  tag,
  primaryColor = "#10B981",
  secondaryColor = "#0F172A",
  crestStyle = "shield",
  size = 36,
  className = "",
}: TeamCrestProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `crest_grad_${uid}`;
  const cleanTag = (tag || "TM").toUpperCase().slice(0, 4);
  const fontSize = cleanTag.length >= 4 ? 13 : cleanTag.length === 3 ? 15 : 18;

  const renderShape = () => {
    switch (crestStyle) {
      case "hexagon":
        return (
          <g>
            <polygon
              points="32,4 56,18 56,46 32,60 8,46 8,18"
              fill={`url(#${gradId})`}
              stroke={primaryColor}
              strokeWidth="2.5"
            />
            <polygon
              points="32,10 50,21 50,43 32,54 14,43 14,21"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>
        );
      case "wing":
        return (
          <g>
            <path
              d="M8 16L24 12L32 8L40 12L56 16L50 38L32 58L14 38L8 16Z"
              fill={`url(#${gradId})`}
              stroke={primaryColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 20L32 14L52 20"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="2"
            />
          </g>
        );
      case "crest":
        return (
          <g>
            <path
              d="M12 10H52V32C52 46 32 58 32 58C32 58 12 46 12 32V10Z"
              fill={`url(#${gradId})`}
              stroke={primaryColor}
              strokeWidth="2.5"
            />
            <path d="M32 10V58" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.5" />
            <path d="M12 22H52" stroke={primaryColor} strokeOpacity="0.55" strokeWidth="2" />
          </g>
        );
      case "shield":
      default:
        return (
          <g>
            <path
              d="M32 5L54 13V31C54 45 43 54 32 59C21 54 10 45 10 31V13L32 5Z"
              fill={`url(#${gradId})`}
              stroke={primaryColor}
              strokeWidth="2.5"
            />
            <path
              d="M32 10L49 16.5V31C49 42 40 49.5 32 54C24 49.5 15 42 15 31V16.5L32 10Z"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.2"
              strokeWidth="1.2"
            />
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
      aria-label={`Escudo ${cleanTag}`}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryColor} stopOpacity="0.92" />
          <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.98" />
        </linearGradient>
      </defs>
      {renderShape()}
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.5"
        style={{ textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}
      >
        {cleanTag}
      </text>
    </svg>
  );
}

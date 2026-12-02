"use client";

import React from "react";

type PatternType = "Builder" | "State" | "Strategy" | "Patrón State + Strategy";

const PATTERN_TOOLTIPS: Record<PatternType, string> = {
  Builder:
    "Patrón Builder: encapsula la construcción paso a paso y valida coherencia antes de instanciar el torneo.",
  State:
    "Patrón State: controla transiciones válidas y bloquea operaciones deportivas incompatibles según el estado.",
  Strategy:
    "Patrón Strategy: intercambia algoritmos de puntuación, desempate y estadísticas sin alterar las entidades.",
  "Patrón State + Strategy":
    "State valida las transiciones en vivo del encuentro; Strategy procesa eventos y marcadores según disciplina.",
};

interface PatternBadgeProps {
  pattern: PatternType;
  className?: string;
}

export function PatternBadge({ pattern, className = "" }: PatternBadgeProps) {
  return (
    <span
      title={PATTERN_TOOLTIPS[pattern]}
      className={`inline-flex cursor-help items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-[var(--text-secondary)] transition hover:border-[var(--accent-esports)] hover:text-[var(--accent-esports)] ${className}`}
    >
      [{pattern}]
    </span>
  );
}

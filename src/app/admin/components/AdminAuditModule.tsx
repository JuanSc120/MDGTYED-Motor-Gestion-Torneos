"use client";

import React, { useMemo, useRef, useState } from "react";
import { Download, Search, ShieldCheck, Upload } from "lucide-react";
import type { AuditLogEntry } from "@/infrastructure/repositories/InMemoryAuditRepository";

type AuditCategoryFilter = "ALL" | "AUTH" | "RULES" | "CORRECTION" | "LIFECYCLE";

interface AdminAuditModuleProps {
  auditLogs: readonly AuditLogEntry[];
  onExportSnapshot: () => void;
  onImportSnapshot: (rawJson: string) => void;
}

const CATEGORY_TABS: ReadonlyArray<{ id: AuditCategoryFilter; label: string }> = [
  { id: "ALL", label: "Todos" },
  { id: "AUTH", label: "Autenticación / 2FA" },
  { id: "RULES", label: "Reglas" },
  { id: "CORRECTION", label: "Correcciones" },
  { id: "LIFECYCLE", label: "Ciclo de vida" },
];

export function AdminAuditModule({
  auditLogs,
  onExportSnapshot,
  onImportSnapshot,
}: AdminAuditModuleProps) {
  const [category, setCategory] = useState<AuditCategoryFilter>("ALL");
  const [search, setSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...auditLogs]
      .reverse()
      .filter((entry) => {
        if (category === "AUTH") {
          if (entry.entityType !== "AUTH" && entry.entityType !== "USER") return false;
        } else if (category === "RULES") {
          if (entry.entityType !== "RULES") return false;
        } else if (category === "CORRECTION") {
          if (entry.entityType !== "CORRECTION") return false;
        } else if (category === "LIFECYCLE") {
          if (
            entry.entityType !== "TOURNAMENT" &&
            entry.entityType !== "MATCH" &&
            entry.entityType !== "PARTICIPANT"
          ) {
            return false;
          }
        }
        if (!q) return true;
        return (
          entry.action.toLowerCase().includes(q) ||
          entry.actor.toLowerCase().includes(q) ||
          entry.reason.toLowerCase().includes(q) ||
          entry.entityId.toLowerCase().includes(q)
        );
      });
  }, [auditLogs, category, search]);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportSnapshot(text);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent-live)]" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
              AUDITLOGSERVICE · INMUTABLE
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Auditoría de Seguridad y Respaldos ({filtered.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
          >
            <Upload className="h-3.5 w-3.5 text-[#FF6B2C]" />
            Importar Snapshot JSON
          </button>
          <button
            type="button"
            onClick={onExportSnapshot}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--accent-esports)]/45 bg-[var(--accent-esports)]/12 px-3.5 py-2 text-xs font-bold text-[var(--accent-esports)] transition hover:bg-[var(--accent-esports)]/20"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Snapshot JSON
          </button>
        </div>
      </div>

      {/* Category Filter Tabs + Search */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center">
        <div
          role="tablist"
          aria-label="Filtrar eventos de auditoría por categoría"
          className="flex flex-wrap gap-1.5"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold transition ${
                  active
                    ? "bg-[#FF6B2C] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar evento, actor o motivo..."
            className="min-h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-esports)] focus:outline-none"
          />
        </div>
      </div>

      {/* Live Audit Stream */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--text-muted)]">
            No se encontraron registros de auditoría para esta categoría.
          </div>
        ) : (
          <ul className="max-h-[560px] space-y-2 overflow-y-auto pr-1 font-mono text-xs">
            {filtered.map((entry) => {
              const badgeClass =
                entry.action.includes("FAILED") || entry.action.includes("SUSPENDED")
                  ? "badge-match-live"
                  : entry.entityType === "AUTH" || entry.entityType === "USER"
                    ? "badge-live"
                    : entry.entityType === "CORRECTION"
                      ? "badge-paused"
                      : entry.entityType === "RULES"
                        ? "badge-open"
                        : "badge-draft";

              return (
                <li
                  key={entry.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {entry.entityType}
                      </span>
                      <span className="font-bold text-[var(--text-primary)]">
                        {entry.action}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="mt-1 font-sans text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">{entry.actor}</strong> (
                    {entry.role}) — {entry.reason}
                  </p>

                  {(entry.previousValue !== undefined || entry.newValue !== undefined) && (
                    <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                      {entry.previousValue !== undefined
                        ? `Anterior: ${JSON.stringify(entry.previousValue)} `
                        : ""}
                      {entry.newValue !== undefined
                        ? `→ Nuevo: ${JSON.stringify(entry.newValue)}`
                        : ""}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

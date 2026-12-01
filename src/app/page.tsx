"use client";

import React, { useCallback, useEffect, useState } from "react";
import { UserRole } from "@/domain/entities/types";
import { MatchControlPanel } from "./components/MatchControlPanel";
import { StandingsTable } from "./components/StandingsTable";
import { TournamentWizard } from "./components/TournamentWizard";
import type { EngineViewPayload } from "./components/types";

type TabId = "standings" | "matches" | "wizard" | "audit";

export default function HomePage() {
  const [role, setRole] = useState<UserRole>("ORGANIZER");
  const [selectedId, setSelectedId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<TabId>("standings");
  const [data, setData] = useState<EngineViewPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const fetchState = useCallback(
    async (tournamentId?: string, nextRole: UserRole = role) => {
      const params = new URLSearchParams({ role: nextRole });
      if (tournamentId) params.set("tournamentId", tournamentId);
      const res = await fetch(`/api/engine?${params.toString()}`, { cache: "no-store" });
      const json = (await res.json()) as EngineViewPayload & { error?: string };
      if (!res.ok) {
        setErrorMessage(json.error ?? "Error al cargar el torneo.");
        return;
      }
      setData(json);
      if (json.selected?.id) {
        setSelectedId(json.selected.id);
      }
    },
    [role]
  );

  useEffect(() => {
    void fetchState(selectedId || undefined, role);
  }, [fetchState, role, selectedId]);

  const handleExecute = async (payload: Record<string, unknown>): Promise<boolean> => {
    setErrorMessage("");
    setStatusMessage("");
    const actor =
      role === "ORGANIZER"
        ? "Juan Carvajal (Organizador)"
        : role === "REFEREE"
          ? "Árbitro / Planillero"
          : "Espectador";

    const res = await fetch("/api/engine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, role, actor }),
    });

    const json = (await res.json()) as EngineViewPayload & { error?: string };
    if (!res.ok) {
      setErrorMessage(json.error ?? "Operación rechazada por las reglas de dominio.");
      return false;
    }

    setData(json);
    if (json.selected?.id) {
      setSelectedId(json.selected.id);
    }
    setStatusMessage("Operación ejecutada y validada correctamente.");
    return true;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              MDGTYED — Motor de Gestión de Torneos
            </h1>
            <p className="text-xs text-slate-600">
              Clean Architecture · Patrones GoF (Builder, State, Strategy) · TypeScript Estricto
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex flex-col text-xs font-semibold text-slate-700">
              Rol activo
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="min-h-11 rounded-lg border border-slate-400 bg-white px-3 text-xs font-medium"
              >
                <option value="ORGANIZER">Organizador / Administrador</option>
                <option value="REFEREE">Planillero / Árbitro</option>
                <option value="SPECTATOR">Espectador / Participante</option>
              </select>
            </label>

            {data && data.tournaments.length > 0 && (
              <label className="flex flex-col text-xs font-semibold text-slate-700">
                Torneo
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="min-h-11 rounded-lg border border-slate-400 bg-white px-3 text-xs font-medium"
                >
                  {data.tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4">
          <div
            role="tablist"
            aria-label="Módulos del motor deportivo"
            className="flex gap-6 overflow-x-auto"
          >
            {(
              [
                { id: "standings", label: "Posiciones y Estadísticas" },
                { id: "matches", label: "Control de Partidos" },
                { id: "wizard", label: "Crear Torneo (Builder)" },
                { id: "audit", label: "Auditoría" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex-none py-3 text-sm font-semibold text-slate-700 hover:text-slate-950"
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
          >
            {errorMessage}
          </div>
        )}
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            {statusMessage}
          </div>
        )}

        <div role="tabpanel" aria-labelledby="tab-standings" hidden={activeTab !== "standings"}>
          <StandingsTable
            tournament={data?.selected ?? null}
            standings={data?.standings ?? []}
            teamStats={data?.teamStats ?? []}
            playerStats={data?.playerStats ?? []}
            role={role}
            accessRestricted={data?.accessRestricted}
            onExecute={handleExecute}
          />
        </div>

        <div role="tabpanel" aria-labelledby="tab-matches" hidden={activeTab !== "matches"}>
          <MatchControlPanel
            tournament={data?.selected ?? null}
            role={role}
            onExecute={handleExecute}
          />
        </div>

        <div role="tabpanel" aria-labelledby="tab-wizard" hidden={activeTab !== "wizard"}>
          <TournamentWizard role={role} onExecute={handleExecute} />
        </div>

        <div role="tabpanel" aria-labelledby="tab-audit" hidden={activeTab !== "audit"}>
          <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-xl font-bold text-slate-900">
              Historial de Auditoría (Inmutable)
            </h2>
            {role === "SPECTATOR" ? (
              <p className="text-sm text-slate-600">
                La consulta de auditoría está reservada para Organizadores y Árbitros.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {(data?.auditLog ?? []).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5"
                  >
                    <div className="flex flex-wrap justify-between gap-2 font-semibold text-slate-900">
                      <span>
                        [{entry.entityType}] {entry.action}
                      </span>
                      <span className="text-xs text-slate-500">{entry.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-700">
                      Responsable: {entry.actor} ({entry.role}) — Motivo: {entry.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

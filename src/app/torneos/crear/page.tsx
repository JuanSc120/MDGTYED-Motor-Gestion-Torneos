"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { TournamentFormat } from "@/domain/entities/types";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { Navbar } from "@/app/components/Navbar";
import { TournamentWizard } from "@/app/components/TournamentWizard";
import { useAuthSession } from "@/app/components/useMdgtyedStore";

const VALID_FORMATS: readonly TournamentFormat[] = [
  "ROUND_ROBIN",
  "SINGLE_ELIMINATION",
  "DOUBLE_ELIMINATION",
  "SWISS_STAGE",
  "GROUPS_PLAYOFFS",
];

function CreateTournamentContent() {
  const { role, isAuthenticated, actorName, ready } = useAuthSession();
  const searchParams = useSearchParams();
  const formatParam = searchParams.get("format") as TournamentFormat | null;
  const initialFormat =
    formatParam && VALID_FORMATS.includes(formatParam) ? formatParam : undefined;

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar role={role} showCreateButton={false} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-esports)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Hub Competitivo
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Asistente Modular de Torneo
              </h1>
              <PatternBadge pattern="Builder" />
            </div>
          </div>
        </div>

        {!ready ? (
          <div className="h-96 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        ) : (
          <TournamentWizard
            role={role}
            isAuthenticated={isAuthenticated}
            defaultOrganizerName={actorName !== "Visitante" ? actorName : undefined}
            initialFormat={initialFormat}
          />
        )}
      </main>
    </div>
  );
}

export default function CreateTournamentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-app)] p-8">
          <div className="mx-auto h-96 max-w-6xl animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </div>
      }
    >
      <CreateTournamentContent />
    </Suspense>
  );
}

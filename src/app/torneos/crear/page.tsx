"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PatternBadge } from "@/components/branding/PatternBadge";
import { Navbar } from "@/app/components/Navbar";
import { TournamentWizard } from "@/app/components/TournamentWizard";
import { useActiveRole, useMdgtyedContainer } from "@/app/components/useMdgtyedStore";

export default function CreateTournamentPage() {
  const [role, setRole] = useActiveRole();
  const { container } = useMdgtyedContainer();

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <Navbar role={role} onRoleChange={setRole} showCreateButton={false} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-emerald-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Dashboard
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-black tracking-tight text-white">
                Asistente de Creación de Torneo
              </h1>
              <PatternBadge pattern="Builder" />
            </div>
          </div>
        </div>

        {!container ? (
          <div className="h-96 animate-pulse rounded-2xl border border-[#243047] bg-[#111827]" />
        ) : (
          <TournamentWizard container={container} role={role} />
        )}
      </main>
    </div>
  );
}

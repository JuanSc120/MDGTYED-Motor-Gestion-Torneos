"use client";

import React from "react";
import Link from "next/link";
import { Plus, Shield, Trophy } from "lucide-react";
import { UserRole } from "@/domain/entities/types";
import { ROLE_LABELS } from "./types";

interface NavbarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  showCreateButton?: boolean;
}

export function Navbar({
  role,
  onRoleChange,
  showCreateButton = true,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1e293b] bg-[#0b101b]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 transition group-hover:border-emerald-400/60 group-hover:bg-emerald-500/20">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-white">
                MDGTYED
              </span>
              <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Multi-Sport & Esports
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Motor de Gestión de Torneos · Builder · State · Strategy
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-[#243047] bg-[#111827] px-3 py-1.5 text-xs text-slate-300">
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-semibold text-slate-400">Rol:</span>
            <select
              aria-label="Rol activo"
              value={role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="bg-transparent font-semibold text-white outline-none"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r} className="bg-[#111827] text-slate-100">
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>

          {showCreateButton && role === "ORGANIZER" && (
            <Link
              href="/torneos/crear"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Crear Nuevo Torneo
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

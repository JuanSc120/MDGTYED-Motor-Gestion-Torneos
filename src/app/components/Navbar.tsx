"use client";

import React from "react";
import Link from "next/link";
import { Eye, Gavel, Plus, ShieldCheck, Trophy } from "lucide-react";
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
  const RoleIcon =
    role === "ORGANIZER" ? ShieldCheck : role === "REFEREE" ? Gavel : Eye;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#090D16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-400 transition group-hover:border-emerald-400/60 group-hover:bg-emerald-500/20">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-white">
                MDGTYED
              </span>
              <span className="rounded border border-white/10 bg-[#0F1623] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                BROADCAST HUD
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Motor Multideporte & Esports · Builder · State · Strategy
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0F1623] px-3 py-1.5 text-xs text-slate-300">
            <RoleIcon
              className={`h-3.5 w-3.5 ${
                role === "ORGANIZER"
                  ? "text-emerald-400"
                  : role === "REFEREE"
                    ? "text-amber-400"
                    : "text-sky-400"
              }`}
            />
            <span className="font-semibold text-slate-400">Rol RBAC:</span>
            <select
              aria-label="Rol activo"
              value={role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="bg-transparent font-semibold text-white outline-none"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r} className="bg-[#0F1623] text-slate-100">
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>

          {showCreateButton && role === "ORGANIZER" && (
            <Link
              href="/torneos/crear"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Crear Torneo
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

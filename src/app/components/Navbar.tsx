"use client";

import React from "react";
import Link from "next/link";
import { Eye, Gavel, Moon, Plus, Search, ShieldCheck, Sun } from "lucide-react";
import { UserRole } from "@/domain/entities/types";
import { MdgtyedBrandLogo } from "@/components/BrandLogos";
import { ROLE_LABELS } from "./types";
import { useTheme } from "./useTheme";

interface NavbarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  showCreateButton?: boolean;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export function Navbar({
  role,
  onRoleChange,
  showCreateButton = true,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const RoleIcon =
    role === "ORGANIZER" ? ShieldCheck : role === "REFEREE" ? Gavel : Eye;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
        <div className="flex items-center gap-6">
          <Link href="/" className="group flex items-center gap-3">
            <MdgtyedBrandLogo size={38} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  MDGTYED
                </span>
                <span className="badge-open rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                  BROADCAST HUB
                </span>
              </div>
              <p className="hidden text-[11px] text-[var(--text-secondary)] sm:block">
                Competitive Tournament Engine
              </p>
            </div>
          </Link>

          <nav aria-label="Navegación principal" className="hidden items-center gap-5 lg:flex">
            <Link
              href="/#explorar-torneos"
              className="text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              Explorar Torneos
            </Link>
            <Link
              href="/#formatos"
              className="text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              Formatos
            </Link>
            <Link
              href="/#funcionalidades"
              className="text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              Estadísticas
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {onSearchChange && (
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="search"
                aria-label="Buscar torneos o clubes"
                value={searchQuery ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar torneo o club..."
                className="min-h-9 w-52 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-esports)] focus:outline-none"
              />
            </div>
          )}

          {/* Theme Switcher Button (Dark Obsidian Apex <-> Light Daylight Broadcast) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"
            }
            title={
              theme === "dark"
                ? "Activar Modo Claro (Daylight Broadcast)"
                : "Activar Modo Oscuro (Obsidian Apex)"
            }
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden xl:inline">Claro</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" />
                <span className="hidden xl:inline">Oscuro</span>
              </>
            )}
          </button>

          <label className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
            <RoleIcon
              className={`h-3.5 w-3.5 ${
                role === "ORGANIZER"
                  ? "text-[var(--accent-live)]"
                  : role === "REFEREE"
                    ? "text-[var(--accent-primary)]"
                    : "text-[var(--accent-esports)]"
              }`}
            />
            <span className="hidden font-mono text-[11px] font-semibold uppercase sm:inline">
              Rol:
            </span>
            <select
              aria-label="Rol activo"
              value={role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="bg-transparent font-semibold text-[var(--text-primary)] outline-none"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option
                  key={r}
                  value={r}
                  className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>

          {showCreateButton && role === "ORGANIZER" && (
            <Link
              href="/torneos/crear"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_2px_12px_-3px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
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

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Eye,
  Gavel,
  LayoutDashboard,
  LogIn,
  LogOut,
  MailCheck,
  Moon,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import { UserRole } from "@/domain/entities/types";
import { MdgtyedBrandLogo } from "@/components/BrandLogos";
import { ROLE_LABELS } from "./types";
import { useAuthSession } from "./useMdgtyedStore";
import { useTheme } from "./useTheme";

interface NavbarProps {
  role?: UserRole;
  onRoleChange?: (role: UserRole) => void;
  showCreateButton?: boolean;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function Navbar({
  role: propRole,
  showCreateButton = true,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { session, user, role: sessionRole, ready, logout } = useAuthSession();

  const role = ready ? sessionRole : (propRole ?? "SPECTATOR");

  const [menuOpen, setMenuOpen] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSecurityModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/torneos/crear")) {
      router.push("/login");
    } else {
      router.refresh();
    }
  };

  const RoleIcon =
    role === "ORGANIZER" ? ShieldCheck : role === "REFEREE" ? Gavel : Eye;

  return (
    <>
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
              {session?.role === "ORGANIZER" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#FF6B2C]/35 bg-[#FF6B2C]/10 px-2.5 py-1 text-xs font-bold text-[#FF6B2C] transition hover:bg-[#FF6B2C]/20"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Panel Admin
                </Link>
              )}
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

            {/* Theme Switcher Button */}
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

            {showCreateButton && role === "ORGANIZER" && (
              <Link
                href="/torneos/crear"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_2px_12px_-3px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Crear Torneo
              </Link>
            )}

            {/* Authenticated User Menu OR Public Visitor Login/Register */}
            {ready && session && user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-left text-xs transition hover:border-[var(--border-strong)]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FF6B2C] font-mono text-[11px] font-bold text-white">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden min-w-0 sm:block">
                    <span className="block truncate font-semibold text-[var(--text-primary)]">
                      {user.name}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[10px]">
                      <span
                        className={
                          role === "ORGANIZER"
                            ? "text-[#FF6B2C]"
                            : role === "REFEREE"
                              ? "text-[var(--accent-esports)]"
                              : "text-[var(--text-secondary)]"
                        }
                      >
                        {ROLE_LABELS[role]}
                      </span>
                      {session.twoFactorVerified ? (
                        <span className="inline-flex items-center gap-0.5 text-[var(--accent-live)]">
                          <ShieldCheck className="h-3 w-3" />
                          2FA Verificado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[var(--text-muted)]">
                          <ShieldAlert className="h-3 w-3" />
                          Sin 2FA
                        </span>
                      )}
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-2xl"
                  >
                    <div className="mb-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                          {user.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            session.twoFactorVerified ? "badge-live" : "badge-draft"
                          }`}
                        >
                          <RoleIcon className="h-3 w-3" />
                          {user.role}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-secondary)]">
                        {user.email}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px]">
                        <span className="inline-flex items-center gap-1 text-[var(--accent-live)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          JWT HttpOnly · 2FA Activo
                        </span>
                      </div>
                    </div>

                    {role === "ORGANIZER" && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-[#FF6B2C] transition hover:bg-[#FF6B2C]/10"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Panel Admin (/admin)
                      </Link>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setSecurityModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
                    >
                      <MailCheck className="h-4 w-4 text-[var(--accent-esports)]" />
                      Estado de Seguridad 2FA
                    </button>

                    <div className="my-1.5 border-t border-[var(--border-subtle)]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-bold text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Cerrar Sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-secondary)] sm:inline-flex">
                  <Eye className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
                  Visitante
                </span>
                <Link
                  href="/registro"
                  className="hidden min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-esports)] sm:inline-flex"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
                  Registrarse
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_2px_12px_-3px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Iniciar Sesión
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Security Info Modal */}
      {securityModalOpen && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="security-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2
                  id="security-modal-title"
                  className="font-display text-lg font-bold text-[var(--text-primary)]"
                >
                  Seguridad de Cuenta (SQLite + 2FA)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Tu sesión utiliza JWT firmado en cookie <code>HttpOnly</code> con verificación OTP por correo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                aria-label="Cerrar modal"
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <p className="font-semibold text-[var(--text-primary)]">
                  Cuenta: <span className="font-mono text-[var(--accent-esports)]">{user.email}</span>
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  Rol RBAC asignado en servidor: <strong className="text-[var(--text-primary)]">{user.role}</strong>
                </p>
                <p className="mt-1 text-[var(--accent-live)] font-semibold">
                  Doble factor OTP por correo electrónico activo (expiración 10 min · bloqueo tras 5 intentos).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="w-full rounded-xl bg-[#FF6B2C] py-2.5 text-xs font-extrabold text-white hover:bg-[#EA580C]"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Copy,
  Eye,
  Gavel,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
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
  const { container, session, user, role: sessionRole, ready, refreshAuth, logout } =
    useAuthSession();

  const role = ready ? sessionRole : (propRole ?? "SPECTATOR");

  const [menuOpen, setMenuOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [modalError, setModalError] = useState("");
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
        setBackupModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const openBackupModal = () => {
    if (!container || !user || !session) return;
    setModalError("");
    try {
      const codes = container.authService.getBackupCodes(
        user.id,
        session.role,
        user.id
      );
      setBackupCodes(codes);
      setBackupModalOpen(true);
      setMenuOpen(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "No se pudieron cargar los códigos.");
    }
  };

  const handleRegenerateCodes = () => {
    if (!container || !user || !session) return;
    setModalError("");
    try {
      const next = container.authService.regenerateBackupCodes(
        user.id,
        user.name,
        session.role,
        user.id
      );
      setBackupCodes(next);
      refreshAuth();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "No se pudieron regenerar.");
    }
  };

  const handleToggleOwn2FA = () => {
    if (!container || !user) return;
    setModalError("");
    try {
      container.authService.toggleOwnTwoFactor(user.id, !user.twoFactorEnabled);
      refreshAuth();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "No se pudo cambiar el estado 2FA.");
    }
  };

  const handleCopyAllCodes = async () => {
    if (backupCodes.length === 0) return;
    try {
      await navigator.clipboard.writeText(backupCodes.join("\n"));
      setCopiedBackup(true);
      setTimeout(() => setCopiedBackup(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    if (pathname?.startsWith("/admin")) {
      router.push("/login");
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

            {showCreateButton && role === "ORGANIZER" && (
              <Link
                href="/torneos/crear"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_2px_12px_-3px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Crear Torneo
              </Link>
            )}

            {/* Authenticated User Menu OR Login CTA */}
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
                          {role}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-secondary)]">
                        {user.email}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px]">
                        {session.twoFactorVerified ? (
                          <span className="inline-flex items-center gap-1 text-[var(--accent-live)]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            2FA Verificado (Sesión Activa)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            {user.twoFactorEnabled ? "2FA Habilitado" : "Sin 2FA activo"}
                          </span>
                        )}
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
                      onClick={openBackupModal}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-elevated)]"
                    >
                      <KeyRound className="h-4 w-4 text-[var(--accent-esports)]" />
                      Ver códigos de respaldo 2FA
                    </button>

                    <div className="my-1.5 border-t border-[var(--border-subtle)]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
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

      {/* Modal: Backup Codes 2FA */}
      {backupModalOpen && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="backup-codes-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2
                  id="backup-codes-title"
                  className="font-display text-lg font-bold text-[var(--text-primary)]"
                >
                  Códigos de Respaldo 2FA
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Cada código es de un solo uso para recuperar acceso sin OTP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBackupModalOpen(false)}
                aria-label="Cerrar modal"
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400">
                {modalError}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              {backupCodes.length === 0 ? (
                <p className="col-span-2 text-xs text-[var(--text-muted)]">
                  No te quedan códigos disponibles. Regenera un nuevo lote.
                </p>
              ) : (
                backupCodes.map((code) => (
                  <div
                    key={code}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-center font-mono text-xs font-bold tracking-wider text-[var(--text-primary)] tabular-nums"
                  >
                    {code}
                  </div>
                ))
              )}
            </div>

            {user.role !== "ORGANIZER" && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-[var(--text-primary)]">
                    Doble Factor (2FA) en mi cuenta
                  </span>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {user.twoFactorEnabled ? "Activo al iniciar sesión" : "Opcional / Desactivado"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleOwn2FA}
                  className={`rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                    user.twoFactorEnabled
                      ? "badge-live border"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                  }`}
                >
                  {user.twoFactorEnabled ? "Desactivar" : "Activar 2FA"}
                </button>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={handleCopyAllCodes}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                {copiedBackup ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent-live)]" />
                    Copiados
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar todos
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleRegenerateCodes}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#EA580C]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerar códigos
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

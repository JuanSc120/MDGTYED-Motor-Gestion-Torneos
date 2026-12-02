"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { Tournament } from "@/domain/entities/Tournament";
import type { UserRole } from "@/domain/entities/types";
import { MdgtyedBrandLogo } from "@/components/BrandLogos";
import { ROLE_LABELS } from "@/app/components/types";
import { useAuthSession } from "@/app/components/useMdgtyedStore";
import { useTheme } from "@/app/components/useTheme";
import { AdminAuditModule } from "./components/AdminAuditModule";
import { AdminOverviewModule } from "./components/AdminOverviewModule";
import { AdminTournamentsModule } from "./components/AdminTournamentsModule";
import { AdminUsersModule } from "./components/AdminUsersModule";

type AdminModuleId = "overview" | "tournaments" | "users" | "audit";

const SIDEBAR_MODULES: ReadonlyArray<{
  id: AdminModuleId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Resumen Ejecutivo", icon: LayoutDashboard },
  { id: "tournaments", label: "Gestión de Torneos", icon: Trophy },
  { id: "users", label: "Usuarios y 2FA", icon: Users },
  { id: "audit", label: "Auditoría y Respaldos", icon: FileText },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { container, session, user, ready, refreshAuth, logout } = useAuthSession();

  const [activeModule, setActiveModule] = useState<AdminModuleId>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [revisionTick, setRevisionTick] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!session || (session.role === "ORGANIZER" && !session.twoFactorVerified)) {
      router.replace("/login?redirect=/admin");
    }
  }, [ready, session, router]);

  const tournaments = useMemo(() => {
    if (!container) return [];
    return container.tournamentRepo.findAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, revisionTick]);

  const users = useMemo(() => {
    if (!container || !session || session.role !== "ORGANIZER") return [];
    return container.authService.listUsers(session.role);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, session, revisionTick]);

  const auditLogs = useMemo(() => {
    if (!container) return [];
    return container.auditService.getAllHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, revisionTick]);

  const bumpRefresh = () => {
    setRevisionTick((v) => v + 1);
    refreshAuth();
  };

  const runAdminAction = (fn: () => void, successText: string) => {
    setErrorMessage("");
    setStatusMessage("");
    try {
      fn();
      bumpRefresh();
      setStatusMessage(successText);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo completar la acción administrativa."
      );
    }
  };

  const handleExportSnapshot = () => {
    if (!container) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      tournaments: JSON.parse(container.tournamentRepo.exportSnapshot()),
      users: JSON.parse(container.authRepo.exportUsersSnapshot()),
      auditLog: container.auditService.getAllHistory(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mdgtyed-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMessage("Snapshot completo del sistema descargado en formato JSON.");
  };

  const handleImportSnapshot = (rawJson: string) => {
    if (!container || !session || !user) return;
    runAdminAction(() => {
      const parsed = JSON.parse(rawJson) as unknown;
      if (Array.isArray(parsed)) {
        container.tournamentRepo.importSnapshot(rawJson);
      } else if (parsed && typeof parsed === "object") {
        const obj = parsed as { tournaments?: unknown; users?: unknown };
        if (Array.isArray(obj.tournaments)) {
          container.tournamentRepo.importSnapshot(JSON.stringify(obj.tournaments));
        } else {
          throw new Error("El archivo JSON no contiene un arreglo válido de torneos.");
        }
        if (Array.isArray(obj.users)) {
          container.authRepo.importUsersSnapshot(JSON.stringify(obj.users));
        }
      } else {
        throw new Error("Formato de snapshot JSON inválido.");
      }

      container.auditService.record({
        tournamentId: "SYSTEM_AUTH",
        entityType: "TOURNAMENT",
        entityId: "SNAPSHOT",
        action: "SYSTEM_SNAPSHOT_IMPORTED",
        actor: user.name,
        role: session.role,
        reason: "Restauración de snapshot JSON desde Panel Administrativo.",
      });
    }, "Snapshot JSON importado y aplicado correctamente.");
  };

  // Loading or redirecting to /login
  if (!ready || !session || (session.role === "ORGANIZER" && !session.twoFactorVerified)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] p-6 text-[var(--text-primary)]">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <Lock className="mx-auto h-9 w-9 text-[#FF6B2C]" />
          <h1 className="font-display text-lg font-bold">
            Verificando credencial y doble factor (2FA)...
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Si no tienes sesión activa de Organizador, serás redirigido a{" "}
            <code>/login?redirect=/admin</code>.
          </p>
        </div>
      </div>
    );
  }

  // Authenticated as REFEREE or SPECTATOR -> 403 Restricted Access Screen
  if (session.role !== "ORGANIZER") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] p-6 text-[var(--text-primary)]">
        <div className="w-full max-w-lg rounded-2xl border border-rose-500/45 bg-[var(--bg-surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <span className="mt-4 inline-block rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-rose-400">
            ERROR 403 · ACCESO RESTRINGIDO
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-[var(--text-primary)]">
            Se requiere rol Organizador / Admin
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Tu sesión actual corresponde a{" "}
            <strong className="text-[var(--text-primary)]">{user?.name}</strong> con rol{" "}
            <span className="font-mono font-bold text-[var(--accent-esports)]">
              {ROLE_LABELS[session.role]}
            </span>
            . El Panel Administrativo (<code>/admin</code>) es exclusivo para cuentas{" "}
            <code>ORGANIZER</code> con verificación 2FA activa.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al Hub Competitivo
            </Link>
            <Link
              href="/login?redirect=/admin"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#EA580C]"
            >
              Cambiar de Cuenta
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentModuleLabel =
    SIDEBAR_MODULES.find((m) => m.id === activeModule)?.label ?? "Resumen";

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Collapsible Command Center Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 lg:static ${
          sidebarCollapsed ? "w-20" : "w-64"
        } ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div>
          {/* Brand Header */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
              <MdgtyedBrandLogo size={34} />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
                      MDGTYED
                    </span>
                    <span className="rounded bg-[#FF6B2C] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                      ADMIN
                    </span>
                  </div>
                  <p className="truncate font-mono text-[10px] text-[var(--text-secondary)]">
                    Command Center
                  </p>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
              className="hidden rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Cerrar menú"
              className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Admin Identity Pill */}
          {!sidebarCollapsed && user && (
            <div className="m-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6B2C] font-mono text-xs font-bold text-white">
                  {getInitials(user.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                    {user.name}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[var(--text-secondary)]">
                    {user.email}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-[#FF6B2C]">
                  ORGANIZER
                </span>
                <span className="badge-live inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold">
                  <ShieldCheck className="h-3 w-3" />
                  2FA Verificado
                </span>
              </div>
            </div>
          )}

          {/* 4 Module Navigation */}
          <nav aria-label="Módulos administrativos" className="space-y-1 px-2.5 pt-2">
            {SIDEBAR_MODULES.map((mod) => {
              const Icon = mod.icon;
              const active = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(mod.id);
                    setMobileMenuOpen(false);
                  }}
                  title={sidebarCollapsed ? mod.label : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    active
                      ? "border border-[var(--accent-esports)]/45 bg-[var(--bg-elevated)] text-[var(--accent-esports)] shadow-xs"
                      : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>{mod.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="space-y-1.5 border-t border-[var(--border-subtle)] p-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Volver al Hub</span>}
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-500 transition hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      {/* Main Command Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú lateral"
              className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)]">
              <span className="font-bold text-[var(--text-primary)]">MDGTYED</span>
              <span>/</span>
              <span className="text-[var(--accent-esports)]">/admin</span>
              <span className="hidden sm:inline">/</span>
              <span className="hidden font-semibold text-[var(--text-primary)] sm:inline">
                {currentModuleLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-600" />
                  <span className="hidden sm:inline">Oscuro</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportSnapshot}
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)] sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
              Snapshot JSON
            </button>

            <Link
              href="/torneos/crear"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FF6B2C] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#EA580C]"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">Crear Torneo</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
          {errorMessage && (
            <div
              role="alert"
              className="badge-match-live flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage("")}
                aria-label="Cerrar alerta"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="badge-live flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold"
            >
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage("")}
                aria-label="Cerrar aviso"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeModule === "overview" && (
            <AdminOverviewModule
              tournaments={tournaments}
              users={users}
              auditLogs={auditLogs}
              onExportSnapshot={handleExportSnapshot}
              onSelectModule={(mod) => setActiveModule(mod)}
            />
          )}

          {activeModule === "tournaments" && container && user && (
            <AdminTournamentsModule
              tournaments={tournaments}
              onTogglePublish={(t: Tournament) =>
                runAdminAction(
                  () =>
                    container.tournamentService.setPublished(
                      t.id,
                      !t.getIsPublished(),
                      user.name,
                      session.role
                    ),
                  t.getIsPublished()
                    ? `Torneo "${t.name}" ocultado del portal.`
                    : `Torneo "${t.name}" publicado.`
                )
              }
              onOpenRegistration={(t: Tournament) =>
                runAdminAction(
                  () =>
                    container.tournamentService.openRegistration(
                      t.id,
                      user.name,
                      session.role
                    ),
                  `Inscripciones abiertas para "${t.name}".`
                )
              }
              onPause={(t: Tournament) =>
                runAdminAction(
                  () =>
                    container.tournamentService.pauseTournament(
                      t.id,
                      user.name,
                      session.role,
                      "Pausado desde Panel Administrativo"
                    ),
                  `Torneo "${t.name}" pausado.`
                )
              }
              onResume={(t: Tournament) =>
                runAdminAction(
                  () =>
                    container.tournamentService.resumeTournament(
                      t.id,
                      user.name,
                      session.role
                    ),
                  `Torneo "${t.name}" reanudado.`
                )
              }
              onFinalize={(t: Tournament) =>
                runAdminAction(
                  () =>
                    container.tournamentService.finalizeTournament(
                      t.id,
                      user.name,
                      session.role
                    ),
                  `Torneo "${t.name}" finalizado oficialmente.`
                )
              }
            />
          )}

          {activeModule === "users" && container && user && (
            <AdminUsersModule
              users={users}
              currentUserId={user.id}
              onCreateUser={async (input) => {
                setErrorMessage("");
                setStatusMessage("");
                try {
                  const res = await container.authService.createUserByAdmin(
                    input,
                    user.name,
                    session.role
                  );
                  bumpRefresh();
                  setStatusMessage(
                    `Usuario "${res.user.email}" creado con rol ${res.user.role}.`
                  );
                  return res.backupCodes;
                } catch (err) {
                  setErrorMessage(
                    err instanceof Error ? err.message : "Error al crear usuario."
                  );
                  return null;
                }
              }}
              onChangeRole={(targetId: string, nextRole: UserRole) =>
                runAdminAction(
                  () =>
                    container.authService.updateUserRoleAnd2FA(
                      targetId,
                      { role: nextRole },
                      user.name,
                      session.role,
                      user.id
                    ),
                  `Rol actualizado a ${nextRole}.`
                )
              }
              onToggle2FA={(targetId: string, enabled: boolean) =>
                runAdminAction(
                  () =>
                    container.authService.updateUserRoleAnd2FA(
                      targetId,
                      { twoFactorEnabled: enabled },
                      user.name,
                      session.role,
                      user.id
                    ),
                  enabled ? "2FA habilitado para la cuenta." : "2FA deshabilitado."
                )
              }
              onToggleStatus={(targetId: string) =>
                runAdminAction(
                  () =>
                    container.authService.toggleUserStatus(
                      targetId,
                      user.name,
                      session.role,
                      user.id
                    ),
                  "Estado de la cuenta actualizado."
                )
              }
              onGetBackupCodes={(targetId: string) =>
                container.authService.getBackupCodes(targetId, session.role, user.id)
              }
              onRegenerateBackupCodes={(targetId: string) => {
                const codes = container.authService.regenerateBackupCodes(
                  targetId,
                  user.name,
                  session.role,
                  user.id
                );
                bumpRefresh();
                setStatusMessage("Códigos de respaldo 2FA regenerados.");
                return codes;
              }}
            />
          )}

          {activeModule === "audit" && (
            <AdminAuditModule
              auditLogs={auditLogs}
              onExportSnapshot={handleExportSnapshot}
              onImportSnapshot={handleImportSnapshot}
            />
          )}
        </main>
      </div>
    </div>
  );
}

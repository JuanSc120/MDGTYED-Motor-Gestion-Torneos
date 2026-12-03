"use client";

import React, { useState } from "react";
import {
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";

export type AdminGlobalRole = "ADMIN" | "USER";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: AdminGlobalRole;
  twoFactorEnabled: boolean;
  backupCodesCount: number;
  status: "ACTIVE" | "SUSPENDED";
  ownedTournamentsCount?: number;
  staffAssignmentsCount?: number;
  createdAt: string;
  lastLoginAt: string | null;
}

const ADMIN_ROLE_LABELS: Record<AdminGlobalRole, string> = {
  ADMIN: "Administrador Global",
  USER: "Usuario / Organizador",
};

interface AdminUsersModuleProps {
  users: AdminUserItem[];
  currentUserId: string;
  onCreateUser: (input: {
    name: string;
    email: string;
    password: string;
    role: AdminGlobalRole;
    twoFactorEnabled: boolean;
  }) => Promise<string[] | null>;
  onChangeRole: (userId: string, role: AdminGlobalRole) => void;
  onToggle2FA: (userId: string, enabled: boolean) => void;
  onToggleStatus: (userId: string) => void;
  onDeleteUser: (userId: string, email: string) => void;
  onGetBackupCodes: (userId: string) => string[];
  onRegenerateBackupCodes: (userId: string) => string[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export function AdminUsersModule({
  users,
  currentUserId,
  onCreateUser,
  onChangeRole,
  onToggle2FA,
  onToggleStatus,
  onDeleteUser,
  onGetBackupCodes,
  onRegenerateBackupCodes,
}: AdminUsersModuleProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<AdminGlobalRole>("USER");
  const [new2FA, setNew2FA] = useState(true);
  const [creating, setCreating] = useState(false);

  const [codesModalUser, setCodesModalUser] = useState<{
    id: string;
    name: string;
    email: string;
    codes: string[];
  } | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const codes = await onCreateUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        twoFactorEnabled: new2FA,
      });
      if (codes) {
        setShowCreateModal(false);
        setCodesModalUser({
          id: "",
          name: newName,
          email: newEmail,
          codes,
        });
        setNewName("");
        setNewEmail("");
        setNewPassword("");
        setNewRole("USER");
        setNew2FA(true);
      }
    } finally {
      setCreating(false);
    }
  };

  const openCodesModal = (u: AdminUserItem) => {
    const codes = onGetBackupCodes(u.id);
    setCodesModalUser({
      id: u.id,
      name: u.name,
      email: u.email,
      codes,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent-live)]">
            CONTROL DE ACCESO RBAC &amp; 2FA
          </span>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Usuarios, Roles y Seguridad 2FA ({users.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white shadow-[0_4px_14px_-4px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C]"
        >
          <UserPlus className="h-4 w-4" />
          Crear Usuario
        </button>
      </div>

      <div className="table-wrapper">
        <table className="standings-table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol Asignado</th>
              <th>Seguridad 2FA</th>
              <th>Último Acceso</th>
              <th>Estado</th>
              <th>Acciones de Seguridad</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <tr key={u.id}>
                  <th scope="row">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          u.role === "ADMIN"
                            ? "bg-[#FF6B2C] text-white"
                            : "bg-[var(--accent-esports)] text-[#0B0E14]"
                        }`}
                      >
                        {getInitials(u.name)}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                            {u.name}
                          </span>
                          {isSelf && (
                            <span className="badge-open rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold">
                              TÚ
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                          {u.email}
                        </span>
                      </div>
                    </div>
                  </th>

                  <td data-label="Rol">
                    <select
                      aria-label={`Rol de ${u.name}`}
                      disabled={isSelf}
                      value={u.role}
                      onChange={(e) => onChangeRole(u.id, e.target.value as AdminGlobalRole)}
                      className="min-h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {(Object.keys(ADMIN_ROLE_LABELS) as AdminGlobalRole[]).map((r) => (
                        <option key={r} value={r}>
                          {r} — {ADMIN_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td data-label="Seguridad 2FA">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${
                          u.twoFactorEnabled ? "badge-live" : "badge-paused"
                        }`}
                      >
                        {u.twoFactorEnabled ? (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            2FA Activo
                          </>
                        ) : (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Sin 2FA
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => onToggle2FA(u.id, !u.twoFactorEnabled)}
                        title={
                          isSelf
                            ? "No puedes desactivar tu propio 2FA obligatorio"
                            : "Alternar 2FA obligatorio"
                        }
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {u.twoFactorEnabled ? "Desactivar" : "Activar"}
                      </button>
                    </div>
                  </td>

                  <td data-label="Último Acceso" className="font-mono text-xs tabular-nums">
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString()
                      : "Sin accesos"}
                  </td>

                  <td data-label="Estado">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                        u.status === "ACTIVE" ? "badge-live" : "badge-match-live"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          u.status === "ACTIVE"
                            ? "bg-[var(--accent-live)]"
                            : "bg-rose-500"
                        }`}
                      />
                      {u.status === "ACTIVE" ? "Activo" : "Suspendido"}
                    </span>
                  </td>

                  <td data-label="Acciones">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openCodesModal(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[var(--accent-esports)] transition hover:border-[var(--accent-esports)]"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Respaldo ({u.backupCodesCount})
                      </button>

                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => onToggleStatus(u.id)}
                        title={
                          isSelf
                            ? "No puedes suspender tu propia cuenta"
                            : u.status === "ACTIVE"
                              ? "Suspender cuenta"
                              : "Reactivar cuenta"
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          u.status === "ACTIVE"
                            ? "badge-match-live hover:opacity-90"
                            : "badge-live hover:opacity-90"
                        }`}
                      >
                        {u.status === "ACTIVE" ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Suspender
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Reactivar
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => onDeleteUser(u.id, u.email)}
                        title={
                          isSelf
                            ? "No puedes eliminar tu propia cuenta de Administrador global"
                            : "Eliminar usuario y sus torneos asociados"
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 font-mono text-[11px] font-bold text-rose-400 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <h2
                id="create-user-title"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                Crear Nueva Cuenta de Usuario
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Cerrar"
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="admin-new-name"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]"
                >
                  Nombre completo
                </label>
                <input
                  id="admin-new-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Laura Navarro"
                  className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-new-email"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]"
                >
                  Correo electrónico
                </label>
                <input
                  id="admin-new-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="usuario@correo.com"
                  className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-new-pass"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]"
                >
                  Contraseña (mínimo 8 caracteres)
                </label>
                <input
                  id="admin-new-pass"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Contraseña segura"
                  className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-new-role"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]"
                >
                  Rol RBAC
                </label>
                <select
                  id="admin-new-role"
                  value={newRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as AdminGlobalRole;
                    setNewRole(nextRole);
                    setNew2FA(true);
                  }}
                  className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <option value="USER">USER — Usuario / Organizador de Torneos</option>
                  <option value="ADMIN">ADMIN — Administrador Global</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={new2FA}
                  onChange={(e) => setNew2FA(e.target.checked)}
                  className="h-4 w-4 accent-[#FF6B2C]"
                />
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <Lock className="h-3.5 w-3.5 text-[var(--accent-live)]" />
                  Exigir Doble Factor (2FA) al iniciar sesión
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[#FF6B2C] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#EA580C] disabled:opacity-50"
                >
                  {creating ? "Creando..." : "Crear Cuenta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Backup Codes Modal */}
      {codesModalUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-backup-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h2
                  id="admin-backup-title"
                  className="font-display text-lg font-bold text-[var(--text-primary)]"
                >
                  Códigos de Respaldo 2FA
                </h2>
                <p className="mt-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  {codesModalUser.name} ({codesModalUser.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCodesModalUser(null)}
                aria-label="Cerrar"
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {codesModalUser.codes.length === 0 ? (
                <p className="col-span-2 text-xs text-[var(--text-muted)]">
                  No hay códigos restantes disponibles.
                </p>
              ) : (
                codesModalUser.codes.map((c) => (
                  <div
                    key={c}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-center font-mono text-xs font-bold tracking-wider text-[var(--text-primary)]"
                  >
                    {c}
                  </div>
                ))
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              {codesModalUser.id ? (
                <button
                  type="button"
                  onClick={() => {
                    const next = onRegenerateBackupCodes(codesModalUser.id);
                    setCodesModalUser((prev) => (prev ? { ...prev, codes: next } : null));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B2C] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#EA580C]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerar Códigos
                </button>
              ) : (
                <span className="text-xs text-[var(--text-secondary)]">
                  Guarda estos códigos iniciales.
                </span>
              )}
              <button
                type="button"
                onClick={() => setCodesModalUser(null)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

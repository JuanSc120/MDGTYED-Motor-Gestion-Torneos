"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gavel,
  Globe,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  Users,
} from "lucide-react";
import type { UserRole } from "@/domain/entities/types";
import { InvalidTwoFactorCodeError } from "@/domain/errors/DomainError";
import { MdgtyedBrandLogo } from "@/components/BrandLogos";
import { DisciplineBackdrop } from "@/components/DisciplineBackdrop";
import { notifyAuthChanged, useMdgtyedContainer } from "@/app/components/useMdgtyedStore";
import { useTheme } from "@/app/components/useTheme";
import { TwoFactorStep } from "./components/TwoFactorStep";

interface PendingChallengeState {
  challengeId: string;
  maskedEmail: string;
  expiresAt: string;
  demoOtpCode: string;
  userName: string;
  role: UserRole;
  attemptsRemaining: number;
}

interface DemoQuickRoleCard {
  role: UserRole;
  tier: string;
  title: string;
  email: string;
  password: string;
  twoFactorLabel: string;
  twoFactorRequired: boolean;
  description: string;
  permissions: string[];
  accentBorder: string;
  accentText: string;
  accentBg: string;
}

const DEMO_ACCESS_CARDS: readonly DemoQuickRoleCard[] = [
  {
    role: "ORGANIZER",
    tier: "TIER 1",
    title: "Organizador / Admin",
    email: "admin@mdgtyed.com",
    password: "Admin2026!",
    twoFactorLabel: "2FA Obligatorio",
    twoFactorRequired: true,
    description:
      "Control total de torneos, llaves, reglas Strategy, usuarios y consola /admin.",
    permissions: ["Panel /admin", "Gestión Usuarios y 2FA", "Ciclo de vida completo"],
    accentBorder: "border-[#FF6B2C]/45",
    accentText: "text-[#FF6B2C]",
    accentBg: "bg-[#FF6B2C]/12",
  },
  {
    role: "REFEREE",
    tier: "TIER 2",
    title: "Árbitro / Planillero",
    email: "arbitro@mdgtyed.com",
    password: "Arbitro2026!",
    twoFactorLabel: "2FA Obligatorio",
    twoFactorRequired: true,
    description:
      "Operación de planillero en vivo, marcadores, eventos deportivos y consulta de auditoría.",
    permissions: ["Planillero en vivo", "Actas y eventos", "Sin acceso a /admin"],
    accentBorder: "border-[var(--accent-esports)]/45",
    accentText: "text-[var(--accent-esports)]",
    accentBg: "bg-[var(--accent-esports)]/12",
  },
  {
    role: "SPECTATOR",
    tier: "TIER 3",
    title: "Espectador",
    email: "espectador@mdgtyed.com",
    password: "Espectador2026!",
    twoFactorLabel: "2FA Opcional",
    twoFactorRequired: false,
    description:
      "Consulta pública de brackets, tablas, estadísticas por jugador y exportación CSV/JSON.",
    permissions: ["Torneos publicados", "Brackets y tablas", "2FA configurable"],
    accentBorder: "border-[var(--border-strong)]",
    accentText: "text-[var(--text-primary)]",
    accentBg: "bg-[var(--bg-elevated)]",
  },
];

function sanitizeRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = sanitizeRedirect(searchParams.get("redirect"));

  const { theme, toggleTheme } = useTheme();
  const { container } = useMdgtyedContainer();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Register fields (Spectator)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regEnable2FA, setRegEnable2FA] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [challenge, setChallenge] = useState<PendingChallengeState | null>(null);

  const navigateAfterLogin = (role: UserRole, userName: string) => {
    try {
      window.sessionStorage.setItem(
        "mdgtyed_login_welcome",
        JSON.stringify({ role, userName, at: Date.now() })
      );
    } catch {
      // Ignore storage failures
    }
    notifyAuthChanged();

    if (role === "ORGANIZER") {
      router.push(redirectTarget ?? "/admin");
      return;
    }
    if (redirectTarget && !redirectTarget.startsWith("/admin")) {
      router.push(redirectTarget);
      return;
    }
    router.push("/");
  };

  const handleQuickFill = (card: DemoQuickRoleCard) => {
    setMode("login");
    setChallenge(null);
    setErrorMessage("");
    setInfoMessage(
      `Credenciales de ${card.title} cargadas (${card.twoFactorLabel}). Pulsa "Iniciar Sesión" para continuar.`
    );
    setEmail(card.email);
    setPassword(card.password);
  };

  const handleStepOneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!container) return;
    setErrorMessage("");
    setInfoMessage("");
    setSubmitting(true);

    try {
      const result = await container.authService.loginStepOne(email, password);
      if (result.status === "2FA_REQUIRED") {
        setChallenge({
          challengeId: result.challengeId,
          maskedEmail: result.maskedEmail,
          expiresAt: result.expiresAt,
          demoOtpCode: result.demoOtpCode,
          userName: result.userName,
          role: result.role,
          attemptsRemaining: 3,
        });
      } else {
        navigateAfterLogin(result.session.role, result.user.name);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No fue posible iniciar sesión."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTwoFactor = async (code: string) => {
    if (!container || !challenge) return;
    setErrorMessage("");
    setSubmitting(true);

    try {
      const result = await container.authService.verifyTwoFactor(
        challenge.challengeId,
        code
      );
      navigateAfterLogin(result.session.role, result.user.name);
    } catch (err) {
      if (err instanceof InvalidTwoFactorCodeError && err.attemptsRemaining !== undefined) {
        setChallenge((prev) =>
          prev ? { ...prev, attemptsRemaining: err.attemptsRemaining! } : null
        );
      }
      setErrorMessage(
        err instanceof Error ? err.message : "Código de doble factor inválido."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (!container || !challenge) return;
    setErrorMessage("");
    try {
      const resent = container.authService.resendTwoFactorCode(challenge.challengeId);
      setChallenge((prev) =>
        prev
          ? {
              ...prev,
              expiresAt: resent.expiresAt,
              demoOtpCode: resent.demoOtpCode,
              attemptsRemaining: 3,
            }
          : null
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo reenviar el código."
      );
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!container) return;
    setErrorMessage("");
    setInfoMessage("");
    setSubmitting(true);

    try {
      const registered = await container.authService.registerUser({
        name: regName,
        email: regEmail,
        password: regPassword,
        enableTwoFactor: regEnable2FA,
      });

      const loginRes = await container.authService.loginStepOne(regEmail, regPassword);
      if (loginRes.status === "2FA_REQUIRED") {
        setInfoMessage(
          `Cuenta creada. Tus códigos de respaldo iniciales: ${registered.backupCodes.slice(0, 2).join(", ")}`
        );
        setChallenge({
          challengeId: loginRes.challengeId,
          maskedEmail: loginRes.maskedEmail,
          expiresAt: loginRes.expiresAt,
          demoOtpCode: loginRes.demoOtpCode,
          userName: loginRes.userName,
          role: loginRes.role,
          attemptsRemaining: 3,
        });
      } else {
        navigateAfterLogin(loginRes.session.role, loginRes.user.name);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No fue posible registrar la cuenta."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuestAccess = () => {
    if (container) {
      container.authService.logout();
      notifyAuthChanged();
    }
    router.push("/");
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Top Global Telemetry Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Link href="/" className="group flex items-center gap-3">
              <MdgtyedBrandLogo size={36} />
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  MDGTYED
                </span>
                <span className="badge-open rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                  BROADCAST HUB
                </span>
              </div>
            </Link>

            <div className="hidden items-center gap-2 border-l border-[var(--border-subtle)] pl-4 font-mono text-[11px] text-[var(--text-secondary)] md:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent-live)]" />
              <span>AUTH ENGINE · RBAC + 2FA</span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-muted)]">SHA-256</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Oscuro</span>
                </>
              )}
            </button>

            <Link
              href="/"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Hub
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Container */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10">
        {/* LEFT 50% (col-span-6): Immersive Brand Hero + 3 Visual RBAC Cards */}
        <section className="space-y-6 lg:col-span-6">
          <div className="space-y-3">
            <div className="badge-open inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider">
              <Lock className="h-3.5 w-3.5" />
              SISTEMA DE AUTORIZACIÓN CENTRALIZADO
            </div>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Motor Competitivo{" "}
              <span className="bg-gradient-to-r from-[#FF6B2C] to-[#06B6D4] bg-clip-text text-transparent">
                Multideporte y Esports
              </span>
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Accede a la plataforma de gestión de brackets, planillero en vivo y
              auditoría federada. Seguridad basada en roles (RBAC) con validación de doble
              factor (OTP de 6 dígitos y códigos de respaldo).
            </p>
          </div>

          {/* Immersive Action Photography Hero Card */}
          <div className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#0B0E14] shadow-[var(--shadow-card)]">
            <div className="relative h-44 w-full overflow-hidden">
              <DisciplineBackdrop
                disciplineId="VALORANT"
                priority
                hoverZoom
                overlayClassName="bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/75 to-[#0B0E14]/25"
              />
              <div className="relative z-10 flex h-full flex-col justify-between p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-black/75 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-xs">
                    <span className="h-2 w-2 rounded-full bg-[#FF6B2C]" />
                    ARENA COMPETITIVA · RBAC 2FA
                  </span>
                  <span className="rounded border border-emerald-400/40 bg-emerald-950/80 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300 backdrop-blur-xs">
                    CLEAN ARCHITECTURE
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-4 w-4 text-[#06B6D4]" />
                    Fútbol · Baloncesto · Voleibol · Valorant · CS2 · EA FC
                  </span>
                  <span className="text-slate-300">Sesiones Auditadas</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Visual RBAC Tier Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Niveles de Acceso y Políticas de Seguridad (RBAC)
              </span>
              <span className="font-mono text-[11px] font-semibold text-[var(--accent-live)]">
                POLÍTICA 2FA ACTIVA
              </span>
            </div>

            {DEMO_ACCESS_CARDS.map((card) => {
              const Icon =
                card.role === "ORGANIZER"
                  ? ShieldCheck
                  : card.role === "REFEREE"
                    ? Gavel
                    : Users;
              return (
                <div
                  key={card.role}
                  className={`flex items-start gap-3.5 rounded-xl border bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-card)] transition ${card.accentBorder}`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${card.accentBorder} ${card.accentBg} ${card.accentText}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                          {card.title}
                        </h2>
                        <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                          {card.tier}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                          card.twoFactorRequired
                            ? card.role === "ORGANIZER"
                              ? "border-[#FF6B2C]/40 bg-[#FF6B2C]/12 text-[#FF6B2C]"
                              : "badge-open"
                            : "badge-draft"
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        {card.twoFactorLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {card.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--text-secondary)]">
                      {card.permissions.map((perm) => (
                        <span key={perm} className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-[var(--accent-live)]" />
                          {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT 50% (col-span-6): Auth Card (Step 1 Credenciales <-> Step 2 2FA) */}
        <section className="space-y-5 lg:col-span-6">
          {/* Step Progress Bar */}
          <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold ${
                    !challenge
                      ? "bg-[#FF6B2C] text-white"
                      : "badge-live border"
                  }`}
                >
                  1
                </span>
                <span className="font-display text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  Credenciales
                </span>
              </div>
              <span className="text-[var(--text-muted)]">→</span>
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold ${
                    challenge
                      ? "bg-[#FF6B2C] text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                  }`}
                >
                  2
                </span>
                <span
                  className={`font-display text-xs font-bold sm:text-sm ${
                    challenge
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  Verificación 2FA
                </span>
              </div>
            </div>

            <span className="badge-live inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-live)]" />
              {challenge ? "ESPERANDO OTP" : "PASO 1 ACTIVO"}
            </span>
          </div>

          {challenge ? (
            <TwoFactorStep
              challengeId={challenge.challengeId}
              maskedEmail={challenge.maskedEmail}
              expiresAt={challenge.expiresAt}
              demoOtpCode={challenge.demoOtpCode}
              userName={challenge.userName}
              submitting={submitting}
              errorMessage={errorMessage}
              attemptsRemaining={challenge.attemptsRemaining}
              onVerify={handleVerifyTwoFactor}
              onResend={handleResendCode}
              onCancel={() => {
                setChallenge(null);
                setErrorMessage("");
              }}
            />
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7">
              {/* Demo Quick Access Panel */}
              <div className="mb-6">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Acceso Rápido para Pruebas / Sustentación
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[var(--accent-esports)]">
                    Autocompletado 1-Click
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {DEMO_ACCESS_CARDS.map((card) => (
                    <button
                      key={card.role}
                      type="button"
                      onClick={() => handleQuickFill(card)}
                      className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition hover:border-[#FF6B2C] ${card.accentBorder} ${card.accentBg}`}
                    >
                      <span className={`font-display text-xs font-bold ${card.accentText}`}>
                        {card.title}
                      </span>
                      <span className="w-full truncate font-mono text-[10px] text-[var(--text-secondary)]">
                        {card.email}
                      </span>
                      <span className="mt-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[var(--text-primary)]">
                        {card.twoFactorLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode Switch: Login vs Spectator Register */}
              <div className="mb-5 flex gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setErrorMessage("");
                    setInfoMessage("");
                  }}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                    mode === "login"
                      ? "bg-[#FF6B2C] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setErrorMessage("");
                    setInfoMessage("");
                  }}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                    mode === "register"
                      ? "bg-[#FF6B2C] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Registrar Espectador
                </button>
              </div>

              {infoMessage && (
                <div
                  role="status"
                  className="badge-open mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
                >
                  {infoMessage}
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="badge-match-live mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
                >
                  {errorMessage}
                </div>
              )}

              {mode === "login" ? (
                <form onSubmit={handleStepOneSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Correo electrónico
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@mdgtyed.com"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-3.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-11 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                        }
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !container}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2C] px-4 py-3 font-display text-sm font-bold text-white shadow-[0_6px_20px_-4px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C] disabled:opacity-50"
                  >
                    <span>{submitting ? "Validando..." : "Iniciar Sesión"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Nombre completo
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ej. Sofía Gómez"
                      className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Correo electrónico
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="sofia@ejemplo.com"
                      className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Contraseña (mínimo 8 caracteres)
                    </label>
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={regEnable2FA}
                      onChange={(e) => setRegEnable2FA(e.target.checked)}
                      className="h-4 w-4 accent-[#FF6B2C]"
                    />
                    <span className="font-semibold text-[var(--text-primary)]">
                      Habilitar Verificación 2FA opcional en mi cuenta de Espectador
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting || !container}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2C] px-4 py-3 font-display text-sm font-bold text-white shadow-[0_6px_20px_-4px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C] disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{submitting ? "Registrando..." : "Crear Cuenta de Espectador"}</span>
                  </button>
                </form>
              )}

              {/* Footer Secondary Options */}
              <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "register" : "login");
                    setErrorMessage("");
                  }}
                  className="font-semibold text-[var(--text-secondary)] underline transition hover:text-[#FF6B2C]"
                >
                  {mode === "login"
                    ? "¿No tienes cuenta? Regístrate como Espectador"
                    : "Ya tengo cuenta — Ir a Iniciar Sesión"}
                </button>

                <button
                  type="button"
                  onClick={handleGuestAccess}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[var(--accent-esports)] transition hover:underline"
                >
                  <span>Entrar como visitante sin cuenta</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-secondary)] sm:flex-row">
          <span>MDGTYED · RBAC + 2FA Engine (SHA-256 · OTP 90s)</span>
          <span>Obsidian Apex &amp; Daylight Broadcast Dual Theme</span>
        </div>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-app)] p-8">
          <div className="mx-auto h-96 max-w-6xl animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

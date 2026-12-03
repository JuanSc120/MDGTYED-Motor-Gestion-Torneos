"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { MdgtyedBrandLogo } from "@/components/BrandLogos";
import { DisciplineBackdrop } from "@/components/DisciplineBackdrop";
import { notifyAuthChanged } from "@/app/components/useMdgtyedStore";
import { useTheme } from "@/app/components/useTheme";
import { OtpDeliveryMeta, TwoFactorStep } from "./components/TwoFactorStep";

interface PendingChallengeState {
  email: string;
  maskedEmail: string;
  expiresAt: string;
  userName: string;
  role: string;
  attemptsRemaining: number;
  delivery?: OtpDeliveryMeta | null;
}

function sanitizeRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = sanitizeRedirect(
    searchParams.get("next") ?? searchParams.get("redirect")
  );

  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [challenge, setChallenge] = useState<PendingChallengeState | null>(null);

  const navigateAfterLogin = (role: string, userName: string) => {
    try {
      window.sessionStorage.setItem(
        "mdgtyed_login_welcome",
        JSON.stringify({ role, userName, at: Date.now() })
      );
    } catch {
      // Ignore storage failures
    }
    notifyAuthChanged();

    if (role === "ADMIN") {
      router.push(redirectTarget ?? "/admin");
      router.refresh();
      return;
    }
    if (redirectTarget && !redirectTarget.startsWith("/admin")) {
      router.push(redirectTarget);
      router.refresh();
      return;
    }
    router.push("/");
    router.refresh();
  };

  const handleStepOneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setInfoMessage("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        email?: string;
        maskedEmail?: string;
        userName?: string;
        role?: string;
        expiresAt?: string;
        delivery?: OtpDeliveryMeta;
      };

      if (!res.ok) {
        setErrorMessage(data.error ?? "Credenciales inválidas.");
        return;
      }

      setResendCooldown(30);
      setChallenge({
        email: data.email ?? email.trim().toLowerCase(),
        maskedEmail: data.maskedEmail ?? email.trim(),
        expiresAt: data.expiresAt ?? new Date(Date.now() + 10 * 60_000).toISOString(),
        userName: data.userName ?? "Usuario",
        role: data.role ?? "USER",
        attemptsRemaining: 5,
        delivery: data.delivery ?? null,
      });
    } catch {
      setErrorMessage("Error de red al conectar con el servidor de autenticación.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (code: string) => {
    if (!challenge) return;
    setErrorMessage("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: challenge.email,
          code,
          purpose: "LOGIN",
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        attemptsRemaining?: number;
        user?: { name: string; role: string };
      };

      if (!res.ok) {
        setChallenge((prev) =>
          prev
            ? {
                ...prev,
                attemptsRemaining:
                  typeof data.attemptsRemaining === "number"
                    ? data.attemptsRemaining
                    : Math.max(0, prev.attemptsRemaining - 1),
              }
            : null
        );
        setErrorMessage(data.error ?? "Código OTP inválido o expirado.");
        return;
      }

      navigateAfterLogin(
        data.user?.role ?? challenge.role,
        data.user?.name ?? challenge.userName
      );
    } catch {
      setErrorMessage("Error de red al validar el código OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challenge) return;
    setErrorMessage("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: challenge.email,
          purpose: "LOGIN",
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        waitSeconds?: number;
        expiresAt?: string;
        delivery?: OtpDeliveryMeta;
      };

      if (!res.ok) {
        if (typeof data.waitSeconds === "number") {
          setResendCooldown(data.waitSeconds);
        }
        setErrorMessage(data.error ?? "No se pudo reenviar el código.");
        return;
      }

      setResendCooldown(30);
      setChallenge((prev) =>
        prev
          ? {
              ...prev,
              expiresAt: data.expiresAt ?? new Date(Date.now() + 10 * 60_000).toISOString(),
              attemptsRemaining: 5,
              delivery: data.delivery ?? prev.delivery,
            }
          : null
      );
      setInfoMessage("Nuevo código OTP generado y enviado a tu correo.");
    } catch {
      setErrorMessage("Error de red al reenviar código OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-3">
              <MdgtyedBrandLogo size={36} />
              <div>
                <span className="font-display text-base font-bold text-[var(--text-primary)]">
                  MDGTYED
                </span>
                <span className="ml-2 rounded border border-[var(--accent-esports)]/40 bg-[var(--accent-esports)]/12 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent-esports)]">
                  AUTH 2FA
                </span>
              </div>
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Hub Público
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/registro"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-esports)]"
            >
              <UserPlus className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
              Crear Cuenta Gratis
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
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
          </div>
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-65px)] max-w-[1440px] items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-10">
        <section className="space-y-6 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
            <DisciplineBackdrop
              disciplineId="VALORANT"
              priority
              overlayClassName="bg-gradient-to-t from-black/92 via-black/75 to-black/45"
            />
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300 backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                PLATAFORMA ABIERTA · 2FA POR CORREO
              </div>
              <h1 className="font-display text-2xl font-bold uppercase leading-tight text-white sm:text-3xl">
                ORGANIZA TUS TORNEOS SIN FRICCIÓN
              </h1>
              <p className="text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                Inicia sesión con tu cuenta personal para crear competiciones deportivas o de
                Esports, invitar planilleros de confianza a tus torneos y proteger tu acceso con
                códigos OTP reales por correo electrónico.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-2 font-mono text-[10px]">
                <div className="rounded-lg border border-white/15 bg-black/55 p-3 text-white backdrop-blur-xs">
                  <span className="flex items-center gap-1.5 font-bold text-[#FF6B2C]">
                    <Trophy className="h-3.5 w-3.5" />
                    PROPIETARIO
                  </span>
                  <span className="mt-1 block text-slate-300">
                    Crea tus torneos, gestiona llaves y reglas
                  </span>
                </div>
                <div className="rounded-lg border border-white/15 bg-black/55 p-3 text-white backdrop-blur-xs">
                  <span className="flex items-center gap-1.5 font-bold text-cyan-300">
                    <Users className="h-3.5 w-3.5" />
                    STAFF INVITADO
                  </span>
                  <span className="mt-1 block text-slate-300">
                    Delega planilleros por torneo vía email
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                  ¿Solo deseas consultar tablas y brackets?
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Los torneos públicos son visibles en modo lectura sin iniciar sesión.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-esports)]"
              >
                <Globe className="h-3.5 w-3.5 text-[var(--accent-esports)]" />
                Explorar
              </Link>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {challenge ? (
              <TwoFactorStep
                key="otp-step"
                email={challenge.email}
                maskedEmail={challenge.maskedEmail}
                expiresAt={challenge.expiresAt}
                userName={challenge.userName}
                submitting={submitting}
                errorMessage={errorMessage}
                attemptsRemaining={challenge.attemptsRemaining}
                delivery={challenge.delivery}
                resendCooldownSeconds={resendCooldown}
                onVerify={handleVerifyOtp}
                onResend={handleResendOtp}
                onCancel={() => {
                  setChallenge(null);
                  setErrorMessage("");
                }}
              />
            ) : (
              <motion.div
                key="credentials-step"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF6B2C]">
                      PASO 1 · CREDENCIALES EN SERVIDOR
                    </span>
                    <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      Iniciar Sesión en MDGTYED
                    </h2>
                  </div>

                  <Link
                    href="/registro"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--accent-esports)] transition hover:border-[var(--accent-esports)]"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Registrarse
                  </Link>
                </div>

                {redirectTarget === "/torneos/crear" && (
                  <div
                    role="status"
                    className="badge-open mb-4 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                  >
                    <Trophy className="h-4 w-4 shrink-0 text-[#FF6B2C]" />
                    <span>
                      Inicia sesión o crea una cuenta gratis para diseñar y administrar tu nuevo
                      torneo. Al terminar volverás directo al asistente.
                    </span>
                  </div>
                )}

                <form onSubmit={handleStepOneSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Correo Electrónico
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tucorreo@dominio.com"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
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
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {infoMessage && (
                    <div
                      role="status"
                      className="badge-open flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{infoMessage}</span>
                    </div>
                  )}

                  {errorMessage && (
                    <div
                      role="alert"
                      className="badge-match-live flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2C] px-5 py-2.5 font-display text-sm font-bold text-white shadow-[0_8px_22px_-6px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C] disabled:opacity-55"
                  >
                    <span>{submitting ? "Enviando código OTP..." : "Continuar y enviar OTP"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
                  <span>¿Aún no tienes cuenta en la plataforma?</span>
                  <Link
                    href="/registro"
                    className="font-bold text-[#FF6B2C] hover:underline"
                  >
                    Crear cuenta gratis y organizar torneos →
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-sm text-[var(--text-secondary)]">
          Cargando acceso MDGTYED...
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { MdgtyedBrandLogo } from "@/components/BrandLogos";
import { DisciplineBackdrop } from "@/components/DisciplineBackdrop";
import { notifyAuthChanged } from "@/app/components/useMdgtyedStore";
import { useTheme } from "@/app/components/useTheme";
import { OtpDeliveryMeta, TwoFactorStep } from "@/app/login/components/TwoFactorStep";

interface PendingRegisterOtp {
  email: string;
  maskedEmail: string;
  expiresAt: string;
  userName: string;
  attemptsRemaining: number;
  delivery?: OtpDeliveryMeta | null;
}

export default function RegisterPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingOtp, setPendingOtp] = useState<PendingRegisterOtp | null>(null);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, password }),
      });

      const data = (await res.json()) as {
        error?: string;
        email?: string;
        maskedEmail?: string;
        userName?: string;
        expiresAt?: string;
        delivery?: OtpDeliveryMeta;
      };

      if (!res.ok) {
        setErrorMessage(data.error ?? "No fue posible crear la cuenta.");
        return;
      }

      setResendCooldown(30);
      setPendingOtp({
        email: data.email ?? email.trim().toLowerCase(),
        maskedEmail: data.maskedEmail ?? email.trim(),
        expiresAt: data.expiresAt ?? new Date(Date.now() + 10 * 60_000).toISOString(),
        userName: data.userName ?? name.trim(),
        attemptsRemaining: 5,
        delivery: data.delivery ?? null,
      });
    } catch {
      setErrorMessage("Error de red al registrar la cuenta.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (code: string) => {
    if (!pendingOtp) return;
    setErrorMessage("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: pendingOtp.email,
          code,
          purpose: "REGISTER",
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        attemptsRemaining?: number;
        user?: { name: string; role: string };
      };

      if (!res.ok) {
        setPendingOtp((prev) =>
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
        setErrorMessage(data.error ?? "Código OTP inválido.");
        return;
      }

      try {
        window.sessionStorage.setItem(
          "mdgtyed_login_welcome",
          JSON.stringify({
            role: data.user?.role ?? "USER",
            userName: data.user?.name ?? pendingOtp.userName,
            at: Date.now(),
          })
        );
      } catch {
        // Ignore
      }
      notifyAuthChanged();
      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Error de red al validar el código OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingOtp) return;
    setErrorMessage("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: pendingOtp.email,
          purpose: "REGISTER",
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
      setPendingOtp((prev) =>
        prev
          ? {
              ...prev,
              expiresAt: data.expiresAt ?? new Date(Date.now() + 10 * 60_000).toISOString(),
              attemptsRemaining: 5,
              delivery: data.delivery ?? prev.delivery,
            }
          : null
      );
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
                  REGISTRO 2FA
                </span>
              </div>
            </Link>
            <Link
              href="/login"
              className="hidden items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Ir a Iniciar Sesión
            </Link>
          </div>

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
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-65px)] max-w-[1440px] items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-10">
        <section className="space-y-6 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
            <DisciplineBackdrop
              disciplineId="FOOTBALL"
              priority
              overlayClassName="bg-gradient-to-t from-black/92 via-black/75 to-black/45"
            />
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                VERIFICACIÓN REAL POR CORREO
              </div>
              <h1 className="font-display text-2xl font-bold uppercase leading-tight text-white sm:text-3xl">
                CREA TU CUENTA GRATIS EN MDGTYED
              </h1>
              <p className="text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                Organiza tus propios torneos multideporte y Esports, invita planilleros de
                confianza y activa tu cuenta en SQLite con verificación OTP por{" "}
                <strong>10 minutos</strong> en tu correo electrónico real.
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {pendingOtp ? (
              <TwoFactorStep
                key="register-otp"
                email={pendingOtp.email}
                maskedEmail={pendingOtp.maskedEmail}
                expiresAt={pendingOtp.expiresAt}
                userName={pendingOtp.userName}
                submitting={submitting}
                errorMessage={errorMessage}
                attemptsRemaining={pendingOtp.attemptsRemaining}
                delivery={pendingOtp.delivery}
                resendCooldownSeconds={resendCooldown}
                onVerify={handleVerifyOtp}
                onResend={handleResendOtp}
                onCancel={() => {
                  setPendingOtp(null);
                  setErrorMessage("");
                }}
              />
            ) : (
              <motion.div
                key="register-form"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent-esports)]">
                      PASO 1 · REGISTRO EN SQLITE
                    </span>
                    <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      Nueva Cuenta de Usuario
                    </h2>
                  </div>
                  <Link
                    href="/login"
                    className="text-xs font-bold text-[#FF6B2C] hover:underline"
                  >
                    ¿Ya tienes cuenta? Inicia sesión
                  </Link>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Nombre Completo
                    </label>
                    <div className="relative">
                      <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="reg-name"
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ej. Laura Valentina"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-esports)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Correo Electrónico Real
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tucorreo@dominio.com"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-esports)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Contraseña (mínimo 6 caracteres)
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-esports)] focus:outline-none"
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
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-esports)] px-5 py-2.5 font-display text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-55"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{submitting ? "Registrando y enviando OTP..." : "Crear Cuenta y Enviar Código"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}

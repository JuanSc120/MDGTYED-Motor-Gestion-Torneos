"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  ExternalLink,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

export interface OtpDeliveryMeta {
  delivered: boolean;
  fallbackMode: boolean;
  previewUrl?: string;
}

interface TwoFactorStepProps {
  email: string;
  maskedEmail: string;
  expiresAt: string;
  userName: string;
  submitting: boolean;
  errorMessage: string;
  attemptsRemaining: number;
  delivery?: OtpDeliveryMeta | null;
  resendCooldownSeconds?: number;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onCancel: () => void;
}

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, secondsLeft);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TwoFactorStep({
  email,
  maskedEmail,
  expiresAt,
  userName,
  submitting,
  errorMessage,
  attemptsRemaining,
  delivery,
  resendCooldownSeconds = 0,
  onVerify,
  onResend,
  onCancel,
}: TwoFactorStepProps) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );
  const [cooldownLeft, setCooldownLeft] = useState<number>(resendCooldownSeconds);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setDigits(["", "", "", "", "", ""]);
    const computeRemaining = () =>
      Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
    setSecondsLeft(computeRemaining());

    const timer = window.setInterval(() => {
      setSecondsLeft(computeRemaining());
    }, 500);

    return () => window.clearInterval(timer);
  }, [email, expiresAt]);

  useEffect(() => {
    setCooldownLeft(resendCooldownSeconds);
    if (resendCooldownSeconds <= 0) return;
    const t = window.setInterval(() => {
      setCooldownLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resendCooldownSeconds]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, [email]);

  const isExpired = secondsLeft <= 0;
  const isLocked = attemptsRemaining <= 0;

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < 6; i++) {
        next[index + i] = cleaned[i]!;
      }
      setDigits(next);
      const nextFocus = Math.min(5, index + cleaned.length);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        const next = [...digits];
        next[index - 1] = "";
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i]!;
    }
    setDigits(next);
    const focusIndex = Math.min(5, pasted.length);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) return;
    await onVerify(code);
  };

  const canSubmit = digits.every((d) => d.length === 1) && !submitting && !isLocked && !isExpired;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="relative rounded-2xl border-2 border-[#FF6B2C]/55 bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7"
    >
      <div className="absolute -top-3 right-5 rounded-full bg-[#FF6B2C] px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow">
        PASO 2 · OTP POR CORREO
      </div>

      <div className="mb-5 flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FF6B2C]/40 bg-[#FF6B2C]/15 text-[#FF6B2C]">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Verificación de Doble Factor (2FA)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Hola <strong className="text-[var(--text-primary)]">{userName}</strong>.
            Ingresa el código OTP de 6 dígitos enviado a{" "}
            <span className="font-mono font-semibold text-[var(--accent-esports)]">
              {maskedEmail}
            </span>
            .
          </p>
        </div>
      </div>

      {delivery?.fallbackMode ? (
        <div className="badge-paused mb-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-bold">
              Modo respaldo SMTP (Ethereal) activado temporalmente
            </p>
            <p className="opacity-90">
              No se pudo conectar al servidor Gmail principal; el código de 6 dígitos fue impreso en la consola del servidor y enviado a Ethereal.
            </p>
            {delivery.previewUrl && (
              <a
                href={delivery.previewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold underline"
              >
                Abrir vista previa del correo
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="badge-live mb-4 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium">
          <MailCheck className="h-4 w-4 shrink-0" />
          <span>
            Correo OTP enviado vía SMTP a <strong>{maskedEmail}</strong>. Revisa tu bandeja de entrada o spam.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              CÓDIGO DE AUTORIZACIÓN (6 DÍGITOS)
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums ${
                isExpired ? "text-rose-500" : "text-[#FF6B2C]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {isExpired
                ? "EXPIRADO (00:00)"
                : `EXPIRA EN ${formatCountdown(secondsLeft)}`}
            </span>
          </div>

          <div
            onPaste={handlePaste}
            className="grid grid-cols-6 gap-2 sm:gap-3"
            role="group"
            aria-label="Código OTP de 6 dígitos"
          >
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={6}
                aria-label={`Dígito ${idx + 1} de 6`}
                disabled={isLocked}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                className={`h-13 w-full rounded-xl border bg-[var(--bg-elevated)] text-center font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums transition focus:border-[#FF6B2C] focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/35 sm:h-14 sm:text-2xl ${
                  digit ? "border-[#FF6B2C]" : "border-[var(--border-subtle)]"
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Consejo: puedes pegar los 6 dígitos directamente en cualquier casilla.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-3 border-y border-[var(--border-subtle)] py-3 font-mono text-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${
                attemptsRemaining > 2
                  ? "bg-[var(--accent-live)]"
                  : attemptsRemaining >= 1
                    ? "bg-amber-500"
                    : "bg-rose-500"
              }`}
            />
            <span className="font-semibold text-[var(--text-primary)]">
              {attemptsRemaining}{" "}
              {attemptsRemaining === 1 ? "intento restante" : "intentos restantes"}
            </span>
          </div>

          <button
            type="button"
            disabled={submitting || cooldownLeft > 0}
            onClick={onResend}
            className="inline-flex items-center gap-1.5 font-bold text-[#FF6B2C] transition hover:underline disabled:opacity-45"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {cooldownLeft > 0
              ? `Reenviar en ${cooldownLeft}s`
              : "Reenviar código OTP"}
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="badge-match-live flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF6B2C] px-4 py-2.5 font-display text-sm font-bold text-white shadow-[0_6px_20px_-4px_rgba(255,107,44,0.45)] transition hover:bg-[#EA580C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {submitting ? "Validando 2FA..." : "Verificar y Acceder"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            title="Regresar al paso anterior"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver
          </button>
        </div>
      </form>
    </motion.div>
  );
}

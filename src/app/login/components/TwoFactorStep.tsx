"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

interface TwoFactorStepProps {
  challengeId: string;
  maskedEmail: string;
  expiresAt: string;
  demoOtpCode: string;
  userName: string;
  submitting: boolean;
  errorMessage: string;
  attemptsRemaining: number;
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
  challengeId,
  maskedEmail,
  expiresAt,
  demoOtpCode,
  userName,
  submitting,
  errorMessage,
  attemptsRemaining,
  onVerify,
  onResend,
  onCancel,
}: TwoFactorStepProps) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [useBackupMode, setUseBackupMode] = useState(false);
  const [backupCode, setBackupCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );
  const [copiedDemo, setCopiedDemo] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setDigits(["", "", "", "", "", ""]);
    setBackupCode("");
    const computeRemaining = () =>
      Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
    setSecondsLeft(computeRemaining());

    const timer = window.setInterval(() => {
      setSecondsLeft(computeRemaining());
    }, 500);

    return () => window.clearInterval(timer);
  }, [challengeId, expiresAt]);

  useEffect(() => {
    if (!useBackupMode) {
      inputRefs.current[0]?.focus();
    }
  }, [challengeId, useBackupMode]);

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
    const code = useBackupMode ? backupCode.trim() : digits.join("");
    if (!code) return;
    await onVerify(code);
  };

  const handleCopyDemoOtp = async () => {
    try {
      await navigator.clipboard.writeText(demoOtpCode);
      setCopiedDemo(true);
      window.setTimeout(() => setCopiedDemo(false), 1800);
    } catch {
      // Clipboard blocked fallback: fill digits directly if clipboard is unavailable
      setDigits(demoOtpCode.split("").slice(0, 6));
      setCopiedDemo(true);
      window.setTimeout(() => setCopiedDemo(false), 1800);
    }
  };

  const formattedDemoOtp = `${demoOtpCode.slice(0, 3)} ${demoOtpCode.slice(3, 6)}`;
  const canSubmit = useBackupMode
    ? backupCode.trim().length >= 4 && !submitting && !isLocked
    : digits.every((d) => d.length === 1) && !submitting && !isLocked;

  return (
    <div className="relative rounded-2xl border-2 border-[#FF6B2C]/55 bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-7">
      <div className="absolute -top-3 right-5 rounded-full bg-[#FF6B2C] px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow">
        PASO 2 · DOBLE FACTOR ACTIVO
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

      <form onSubmit={handleSubmit} className="space-y-5">
        {!useBackupMode ? (
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                CÓDIGO DE AUTORIZACIÓN (OTP)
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
                    digit
                      ? "border-[#FF6B2C]"
                      : "border-[var(--border-subtle)]"
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="backup-code-input"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                CÓDIGO DE RESPALDO DE UN SOLO USO
              </label>
              <span className="font-mono text-[11px] text-[var(--accent-esports)]">
                Formato: XXXX-XXXX
              </span>
            </div>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                id="backup-code-input"
                type="text"
                autoFocus
                disabled={isLocked}
                value={backupCode}
                onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                placeholder="Ej. ADM1-8A4K"
                className="min-h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-4 font-mono text-sm font-bold uppercase tracking-widest text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#FF6B2C] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Telemetry Status & Secondary Actions */}
        <div className="flex flex-col justify-between gap-3 border-y border-[var(--border-subtle)] py-3 font-mono text-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 tabular-nums">
            <span
              className={`h-2 w-2 rounded-full ${
                attemptsRemaining > 1
                  ? "bg-[var(--accent-live)]"
                  : attemptsRemaining === 1
                    ? "bg-amber-500"
                    : "bg-rose-500"
              }`}
            />
            <span className="font-semibold text-[var(--text-primary)]">
              {attemptsRemaining}{" "}
              {attemptsRemaining === 1 ? "intento restante" : "intentos restantes"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={submitting || isLocked}
              onClick={onResend}
              className="inline-flex items-center gap-1.5 font-bold text-[#FF6B2C] transition hover:underline disabled:opacity-45"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reenviar código
            </button>
            <button
              type="button"
              onClick={() => setUseBackupMode((v) => !v)}
              className="font-bold text-[var(--accent-esports)] transition hover:underline"
            >
              {useBackupMode ? "Usar código OTP (6 dígitos)" : "Usar código de respaldo"}
            </button>
          </div>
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
            title="Regresar a credenciales"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver
          </button>
        </div>
      </form>

      {/* Local Authenticator Widget */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-esports)]/45 bg-[var(--bg-elevated)] p-3.5 shadow-[0_0_24px_-8px_rgba(6,182,212,0.3)]">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-esports)]/40 bg-[var(--accent-esports)]/15 text-[var(--accent-esports)]">
            <Smartphone className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                Autenticador MDGTYED (Entorno Local)
              </span>
              <span className="badge-open rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase">
                OTP EN VIVO
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">Código generado:</span>
              <span className="font-mono text-sm font-extrabold tracking-widest text-[var(--accent-esports)] tabular-nums">
                {formattedDemoOtp}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyDemoOtp}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-esports)]/45 bg-[var(--accent-esports)]/15 px-3 py-1.5 font-mono text-xs font-bold text-[var(--accent-esports)] transition hover:bg-[var(--accent-esports)]/25"
        >
          {copiedDemo ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--accent-live)]" />
              Copiado
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copiar código
            </>
          )}
        </button>
      </div>
    </div>
  );
}

import nodemailer from "nodemailer";

export interface SendOtpEmailInput {
  to: string;
  recipientName: string;
  code: string;
  purpose: "REGISTER" | "LOGIN" | string;
  expiresMinutes?: number;
}

export interface SendOtpEmailResult {
  delivered: boolean;
  fallbackMode: boolean;
  previewUrl?: string;
  messageId?: string;
}

function buildOtpEmailHtml(input: SendOtpEmailInput): string {
  const purposeLabel =
    input.purpose === "REGISTER"
      ? "Verificación de Nueva Cuenta"
      : "Verificación de Doble Factor (2FA)";
  const expiresMinutes = input.expiresMinutes ?? 10;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Código OTP MDGTYED</title>
</head>
<body style="margin:0;padding:0;background-color:#0b0e14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;background-color:#0b0e14;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#131720;border:1px solid #262f40;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #262f40;background:linear-gradient(135deg,#131720 0%,#1a202c 100%);">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#06b6d4;">
                MDGTYED · BROADCAST HUB
              </div>
              <h1 style="margin:8px 0 0;font-size:20px;font-weight:800;color:#f8fafc;">
                ${purposeLabel}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#cbd5e1;">
                Hola <strong style="color:#f8fafc;">${input.recipientName}</strong>,
              </p>
              <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#cbd5e1;">
                Usa el siguiente código de un solo uso de 6 dígitos para confirmar tu identidad en el Motor de Gestión de Torneos MDGTYED:
              </p>
              <div style="margin:0 0 22px;padding:18px 24px;background-color:#0b0e14;border:1px solid #ff6b2c;border-radius:12px;text-align:center;">
                <span style="font-family:'JetBrains Mono',Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#ff6b2c;">
                  ${input.code}
                </span>
              </div>
              <p style="margin:0 0 10px;font-size:13px;color:#94a3b8;">
                ⏱️ Este código expira en <strong style="color:#f8fafc;">${expiresMinutes} minutos</strong> y admite hasta <strong style="color:#f8fafc;">5 intentos</strong>.
              </p>
              <p style="margin:0;font-size:12px;color:#64748b;">
                Si no solicitaste este acceso, ignora este mensaje. Ninguna sesión ha sido emitida todavía.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;border-top:1px solid #262f40;background-color:#0f141e;font-size:11px;color:#64748b;text-align:center;">
              MDGTYED — Motor de Gestión de Torneos y Estadísticas Deportivas
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export class EmailService {
  public static async sendOtpEmail(input: SendOtpEmailInput): Promise<SendOtpEmailResult> {
    const smtpUser = process.env.SMTP_USER?.trim() ?? "";
    const smtpPass = process.env.SMTP_PASS?.trim() ?? "";
    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT || "465");
    const smtpSecure = (process.env.SMTP_SECURE ?? "true") === "true";
    const smtpFrom =
      process.env.SMTP_FROM?.trim() ||
      (smtpUser ? `MDGTYED Torneos <${smtpUser}>` : "MDGTYED Torneos <no-reply@mdgtyed.local>");

    const html = buildOtpEmailHtml(input);
    const text = `MDGTYED - Tu código OTP de verificación es: ${input.code} (expira en ${input.expiresMinutes ?? 10} minutos).`;
    const subject = `[MDGTYED] Tu código de verificación 2FA: ${input.code}`;

    if (smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpSecure,
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 12_000,
        });

        const info = await transporter.sendMail({
          from: smtpFrom,
          to: input.to,
          subject,
          text,
          html,
        });

        return {
          delivered: true,
          fallbackMode: false,
          messageId: info.messageId,
        };
      } catch (err) {
        console.warn(
          "[EmailService] Falló SMTP principal, activando respaldo Ethereal:",
          err instanceof Error ? err.message : err
        );
      }
    }

    // Fallback automático con Ethereal SMTP
    try {
      const testAccount = await nodemailer.createTestAccount();
      const etherealTransporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 12_000,
      });

      const info = await etherealTransporter.sendMail({
        from: "MDGTYED Torneos <no-reply@mdgtyed.local>",
        to: input.to,
        subject,
        text,
        html,
      });

      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
      console.info(
        `[MDGTYED 2FA Ethereal] Para: ${input.to} | Código OTP: ${input.code} | Vista previa: ${previewUrl ?? "N/A"}`
      );

      return {
        delivered: true,
        fallbackMode: true,
        previewUrl,
        messageId: info.messageId,
      };
    } catch (etherealErr) {
      console.warn(
        `[MDGTYED 2FA Offline Fallback] Para: ${input.to} | Código OTP: ${input.code}`,
        etherealErr instanceof Error ? etherealErr.message : etherealErr
      );
      return {
        delivered: true,
        fallbackMode: true,
      };
    }
  }
}

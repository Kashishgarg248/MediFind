/**
 * Mail Utility (nodemailer)
 *
 * Sends real email via SMTP when SMTP_HOST/SMTP_USER/SMTP_PASS are set.
 * If they're not set (e.g. local dev without a mail provider configured),
 * this logs to the console instead of throwing, so the rest of the app
 * (donor matching, request creation, etc.) keeps working without a mail
 * account: sending isn't a hard dependency of the core flow.
 */

import nodemailer, { type Transporter } from "nodemailer"

let transporter: Transporter | null | undefined // undefined = not yet initialized

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.warn(
      "[mail] SMTP_HOST/SMTP_USER/SMTP_PASS not set - emails will be logged, not sent. " +
        "Set these env vars (see .env.example) to send real email."
    )
    transporter = null
    return transporter
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587,
    secure: SMTP_PORT === "465",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })

  return transporter
}

export interface SendMailInput {
  to: string
  subject: string
  text: string
  html?: string
}

/**
 * Sends an email. Never throws - a failed/unconfigured mail send should
 * never break the request that triggered it (e.g. creating a blood
 * request should succeed even if a donor's email bounces). Returns
 * whether it was actually sent via SMTP vs. only logged.
 */
export async function sendMail(input: SendMailInput): Promise<{ sent: boolean }> {
  const t = getTransporter()

  if (!t) {
    console.log(`[mail:not-configured] to=${input.to} subject="${input.subject}"`)
    return { sent: false }
  }

  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || "MediFind <no-reply@medifind.app>",
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    })
    return { sent: true }
  } catch (err) {
    console.error("[mail] send failed:", err)
    return { sent: false }
  }
}

/**
 * Sends the same message to many recipients in parallel, without letting
 * one failure stop the others. Used for donor-matching alerts.
 */
export async function sendMailBulk(
  recipients: string[],
  subject: string,
  text: string,
  html?: string
): Promise<{ sentCount: number; total: number }> {
  const results = await Promise.allSettled(
    recipients.map((to) => sendMail({ to, subject, text, html }))
  )
  const sentCount = results.filter((r) => r.status === "fulfilled" && r.value.sent).length
  return { sentCount, total: recipients.length }
}

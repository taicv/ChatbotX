import type { Transporter } from "nodemailer"
import {
  buildPlainEmailHtml,
  type DynamicEmailProps,
} from "./emails/dynamic-template"
import { keys } from "./keys"
import { createSmtpTransporter } from "./transport"

export type {
  DynamicEmailProps,
  MailElementSchema,
} from "./emails/dynamic-template"

// biome-ignore lint/suspicious/useAwait: Preserve the asynchronous public API.
export async function renderDynamicEmailHtml(
  props: DynamicEmailProps,
): Promise<string> {
  return buildPlainEmailHtml(props)
}

export const sendDynamicEmail = async (
  email: string,
  props: DynamicEmailProps,
  options?: { from?: string; transporter?: Transporter },
) => {
  const env = keys()
  const html = await renderDynamicEmailHtml(props)
  const transporter = options?.transporter ?? createSmtpTransporter()
  await transporter.sendMail({
    from: options?.from ?? env.SMTP_FROM,
    to: email,
    subject: props.subject,
    html,
  })
}

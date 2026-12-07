import { z } from "zod"
import { esc } from "./base-template"

export const mailElementTypes = z.enum([
  "heading",
  "text",
  "image",
  "button",
  "spacing",
  "code",
  "line",
])
export type MailElementType = z.infer<typeof mailElementTypes>

export const mailElementSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.enum([
      mailElementTypes.enum.heading,
      mailElementTypes.enum.text,
      mailElementTypes.enum.code,
    ]),
    text: z.string(),
  }),
  z.object({
    type: z.enum([mailElementTypes.enum.image]),
    url: z.string().optional(),
  }),
  z.object({
    type: z.enum([mailElementTypes.enum.line, mailElementTypes.enum.spacing]),
  }),
  z.object({
    type: z.literal(mailElementTypes.enum.button),
    label: z.string().optional(),
    url: z.string().optional(),
  }),
])
export type MailElementSchema = z.infer<typeof mailElementSchema>

export const elements = z.array(mailElementSchema)

export type DynamicEmailProps = {
  brandName: string
  subject: string
  preheader: string
  elements: MailElementSchema[]
}

export function buildPlainEmailHtml(props: DynamicEmailProps): string {
  const pixels: string[] = []
  const body = props.elements
    .map((element) => {
      switch (element.type) {
        case "text":
          return `<div>${element.text}</div>`
        case "heading":
          return `<div style="font-size:18px;font-weight:bold;">${element.text}</div>`
        case "code":
          return `<pre>${esc(element.text)}</pre>`
        case "line":
          return `<hr style="border:0;border-top:1px solid #e5e5e5;margin:16px 0;">`
        case "spacing":
          return `<div style="height:12px;"></div>`
        case "button":
          return element.url
            ? `<div><a href="${esc(element.url)}" style="font-weight:bold;">${esc(element.label ?? "Click here")}</a></div>`
            : ""
        case "image": {
          if (!element.url) {
            return ""
          }
          const url = esc(element.url)
          if (element.url.includes("/email-topic/open?")) {
            pixels.push(`<img src="${url}" width="1" height="1" alt="">`)
            return ""
          }
          return `<img src="${url}" alt="" style="max-width:100%;height:auto;">`
        }
        default:
          return ""
      }
    })
    .join("\n")
  const preheader = props.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(props.preheader)}</div>`
    : ""

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(props.subject)}</title></head><body style="margin:0;">${preheader}<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222222;">${body}</div>${pixels.join("")}</body></html>`
}

export function elementToMjml(element: MailElementSchema): string {
  switch (element.type) {
    // mj-raw passes content through as raw HTML — intentionally unescaped so that
    // HTML anchors (e.g. the unsubscribe link placeholder) render correctly.
    // Email clients strip dangerous tags (<script>, on* handlers) natively.
    case "heading":
      return `
        <mj-section>
          <mj-column>
            <mj-raw>
              <div style="font-size:20px;font-weight:700;color:#1d1c1d;line-height:28px;padding:0;">
                ${element.text}
              </div>
            </mj-raw>
          </mj-column>
        </mj-section>`

    case "text":
      return `
        <mj-section>
          <mj-column>
            <mj-raw>
              <div style="font-size:16px;color:#3c3f44;line-height:24px;padding:0;">
                ${element.text}
              </div>
            </mj-raw>
          </mj-column>
        </mj-section>`

    case "code":
      return `
        <mj-section>
          <mj-column>
            <mj-raw>
              <div style="font-family:monospace,'Courier New';font-size:14px;color:#3c3f44;line-height:22px;background-color:#f4f4f5;padding:12px;">
                ${esc(element.text).replace(/\n/g, "<br />")}
              </div>
            </mj-raw>
          </mj-column>
        </mj-section>`

    case "image":
      return element.url
        ? `
        <mj-section>
          <mj-column>
            <mj-image src="${esc(element.url)}" alt="" />
          </mj-column>
        </mj-section>`
        : ""

    case "button":
      return element.url
        ? `
        <mj-section>
          <mj-column>
            <mj-button background-color="#111111" color="#ffffff" font-size="14px"
              font-weight="700" border-radius="4px" href="${esc(element.url)}">
              ${esc(element.label ?? "Click here")}
            </mj-button>
          </mj-column>
        </mj-section>`
        : ""

    case "line":
      return `
        <mj-section>
          <mj-column>
            <mj-divider border-color="#e8e8e8" border-width="1px" />
          </mj-column>
        </mj-section>`

    case "spacing":
      return `<mj-section padding="12px 0" />`

    default:
      return ""
  }
}

export function buildMjmlTemplate(props: DynamicEmailProps): string {
  const { elements: els } = props
  const bodyElements = els.map(elementToMjml).join("\n")

  return `
    <mjml>
      <mj-head>
        <mj-preview>
          ${esc(props.preheader)}
        </mj-preview>
      </mj-head>
      <mj-body background-color="#ffffff">
        ${bodyElements}

        <mj-section>
          <mj-column>
            <mj-text font-size="12px" color="#888" padding="16px 0 0 0">⚡ Built with chatbotx.io</mj-text>
          </mj-column>
        </mj-section>
      </mj-body>
    </mjml>
  `
}

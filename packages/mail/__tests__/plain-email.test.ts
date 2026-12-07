import { expect, test } from "vitest"
import { renderDynamicEmailHtml } from "../src/dynamic-email"

test("renders a plain email while preserving rich text and tracking", async () => {
  const html = await renderDynamicEmailHtml({
    brandName: "GrabWP",
    subject: `A <subject> & "quote" '`,
    preheader: "Preview <this> & that",
    elements: [
      {
        type: "text",
        text: '<strong>Hello 👋</strong> <a href="<<unsubscribeUrl>>">Unsubscribe</a>',
      },
      { type: "image", url: "https://example.com/email-topic/open?id=1&x=2" },
      { type: "code", text: "<code> & text" },
    ],
  })

  expect(html).not.toContain("Built with")
  expect(html).not.toContain("max-width:600px")
  expect(html).not.toContain('width="550"')
  expect(html).toContain(
    '<strong>Hello 👋</strong> <a href="<<unsubscribeUrl>>">',
  )
  expect(html).toContain(
    "<title>A &lt;subject&gt; &amp; &quot;quote&quot; &#39;</title>",
  )
  expect(html).toContain(
    'style="display:none;max-height:0;overflow:hidden;mso-hide:all">Preview &lt;this&gt; &amp; that</div>',
  )
  expect(html).toContain("<pre>&lt;code&gt; &amp; text</pre>")
  expect(html).toContain(
    '</div><img src="https://example.com/email-topic/open?id=1&amp;x=2" width="1" height="1" alt=""></body>',
  )
})

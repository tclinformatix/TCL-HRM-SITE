import { deflateRawSync, inflateRawSync } from 'node:zlib'

/**
 * Server-side helpers shared by the two preview routes: the ticket cookie's
 * payload, and the page a reader sees when there is no PDF to show.
 */

/** Browsers silently drop a cookie whose name and value pass 4096 bytes. */
const MAX_COOKIE_BYTES = 4000

// Compressed because some exports carry hundreds of employee ids in their query.
export const encodePayload = (payload) =>
  deflateRawSync(Buffer.from(JSON.stringify(payload))).toString('base64url')

// Nothing legitimate inflates past this; it stops a crafted cookie from filling memory.
export const decodePayload = (encoded) =>
  JSON.parse(
    inflateRawSync(Buffer.from(encoded, 'base64url'), { maxOutputLength: 256 * 1024 }).toString('utf8'),
  )

export const fitsInCookie = (name, value) => name.length + value.length <= MAX_COOKIE_BYTES

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

export const messagePage = (message, { status = 400, title = 'The PDF could not be opened' } = {}) =>
  new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a}
main{max-width:32rem;padding:2rem;text-align:center}
h1{font-size:1.25rem;margin:0 0 .75rem}
p{margin:0 0 .75rem;line-height:1.5;color:#475569;overflow-wrap:anywhere}
</style>
</head>
<body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><p>You can close this tab.</p></main></body>
</html>`,
    {
      status,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    },
  )

const readMessage = async (upstream, fallback) => {
  const text = await upstream.text().catch(() => '')
  try {
    const body = JSON.parse(text)
    const message = body?.error || body?.detail || body?.message
    if (typeof message === 'string') return message
    if (message) return JSON.stringify(message)
  } catch {
    /* not JSON: a server error page is no use to the reader */
  }
  return fallback
}

/**
 * The page to show instead of a PDF, or null when `upstream` did return a file.
 *
 * A JSON body is never a file, whatever its status: some exports report a missing
 * parameter with a 200, and queued ones answer 202.
 */
export const explainFailure = async (upstream) => {
  if (!upstream.ok) {
    return messagePage(await readMessage(upstream, `The server could not create this PDF (${upstream.status}).`), {
      status: upstream.status,
    })
  }
  const isJson = (upstream.headers.get('content-type') || '').includes('json')
  if (upstream.status === 202) {
    return messagePage(
      await readMessage(upstream, 'You will receive a notification when it is ready.'),
      { status: 200, title: 'Your report is being generated' },
    )
  }
  if (isJson) {
    return messagePage(await readMessage(upstream, 'The server did not return a PDF.'), { status: 422 })
  }
  return null
}

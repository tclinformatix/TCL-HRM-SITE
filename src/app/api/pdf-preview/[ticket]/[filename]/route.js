import { isAllowedPath, resolveExportUrl, sanitizeFilename } from '../../pdfPreviewUtils'

export async function GET(request, { params }) {
  const ticket = String(params?.ticket || '')
  const requestedFilename = sanitizeFilename(String(params?.filename || 'export.pdf'))
  const cookieName = `pdf_preview_${ticket.replace(/-/g, '')}`
  const encodedPayload = request.cookies.get(cookieName)?.value

  if (!/^[0-9a-f-]{36}$/i.test(ticket) || !encodedPayload) {
    return new Response('PDF preview link is invalid or has expired.', { status: 401 })
  }

  let payload
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'))
  } catch {
    return new Response('PDF preview link is invalid.', { status: 400 })
  }

  // Re-validate the path on replay — the cookie is HttpOnly but the whitelist is
  // what actually keeps this proxy pointed at known report endpoints.
  if (payload.path && !isAllowedPath(payload.path)) {
    return new Response('PDF preview path is not permitted.', { status: 400 })
  }

  const exportUrl = resolveExportUrl(payload)
  if (!exportUrl || !payload.token) {
    return new Response('PDF preview request is invalid.', { status: 400 })
  }

  const upstream = await fetch(exportUrl, {
    headers: {
      Authorization: `Bearer ${payload.token}`,
      ...(request.headers.get('range') ? { Range: request.headers.get('range') } : {}),
    },
    cache: 'no-store',
  })

  if (!upstream.ok) {
    const message = await upstream.text().catch(() => 'Failed to load PDF preview.')
    return new Response(message || 'Failed to load PDF preview.', { status: upstream.status })
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'application/pdf',
      'Content-Disposition': `inline; filename="${requestedFilename}"`,
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
      ...(upstream.headers.get('content-length') ? { 'Content-Length': upstream.headers.get('content-length') } : {}),
      ...(upstream.headers.get('accept-ranges') ? { 'Accept-Ranges': upstream.headers.get('accept-ranges') } : {}),
      ...(upstream.headers.get('content-range') ? { 'Content-Range': upstream.headers.get('content-range') } : {}),
    },
  })
}

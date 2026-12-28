import { isAllowedPath, resolveExportUrl, sanitizeFilename } from '../../pdfPreviewUtils'
import { decodePayload, explainFailure, messagePage } from '../../previewServer'

export async function GET(request, { params }) {
  const ticket = String(params?.ticket || '')
  const requestedFilename = sanitizeFilename(String(params?.filename || 'export.pdf'))
  const cookieName = `pdf_preview_${ticket.replace(/-/g, '')}`
  const encodedPayload = request.cookies.get(cookieName)?.value

  if (!/^[0-9a-f-]{36}$/i.test(ticket) || !encodedPayload) {
    return messagePage('PDF preview link is invalid or has expired.', { status: 401 })
  }

  let payload
  try {
    payload = decodePayload(encodedPayload)
  } catch {
    return messagePage('PDF preview link is invalid.')
  }

  // Re-validate the path on replay — the cookie is HttpOnly but the whitelist is
  // what actually keeps this proxy pointed at known report endpoints.
  if (payload.path && !isAllowedPath(payload.path)) {
    return messagePage('PDF preview path is not permitted.')
  }

  const exportUrl = resolveExportUrl(payload)
  if (!exportUrl || !payload.token) {
    return messagePage('PDF preview request is invalid.')
  }

  const upstream = await fetch(exportUrl, {
    headers: {
      Authorization: `Bearer ${payload.token}`,
      ...(request.headers.get('range') ? { Range: request.headers.get('range') } : {}),
    },
    cache: 'no-store',
  })

  const failure = await explainFailure(upstream)
  if (failure) return failure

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

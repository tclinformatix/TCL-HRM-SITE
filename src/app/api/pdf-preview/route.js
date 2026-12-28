import { getDownloadFilename, isAllowedPath, resolveExportUrl, sanitizeFilename } from './pdfPreviewUtils'
import { encodePayload, explainFailure, fitsInCookie, messagePage } from './previewServer'

export async function POST(request) {
  const formData = await request.formData()
  const source = String(formData.get('source') || '')
  const id = String(formData.get('id') || '')
  const path = String(formData.get('path') || '')
  const query = String(formData.get('query') || '')
  const token = String(formData.get('token') || '')

  if (path && !isAllowedPath(path)) {
    return messagePage('PDF preview path is not permitted.')
  }

  const payloadData = path ? { path, query, token } : { source, id, token }
  const exportUrl = resolveExportUrl(payloadData)

  if (!exportUrl || !token) {
    return messagePage('Invalid PDF preview request.')
  }

  // Checked before the export runs, so an oversized request fails at once.
  const ticket = crypto.randomUUID()
  const cookieName = `pdf_preview_${ticket.replace(/-/g, '')}`
  const payload = encodePayload(payloadData)
  if (!fitsInCookie(cookieName, payload)) {
    return messagePage(
      'Too many individual records are selected for one PDF. Select fewer, or export to Excel instead.',
      { status: 413 },
    )
  }

  const upstream = await fetch(exportUrl, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })

  const failure = await explainFailure(upstream)
  if (failure) return failure

  // The backend names the file {company_short}-{report}-{datetime}; carry that
  // through so the viewer's Download button saves exactly that name.
  const filename = sanitizeFilename(getDownloadFilename(upstream))
  // Drain the body fully rather than .cancel() — cancelling a stream that was
  // never read can leave the underlying keep-alive socket in a bad state in
  // Node's fetch connection pool, which can hang the *next* fetch to this
  // same origin (the GET route's re-fetch, moments later).
  await upstream.arrayBuffer().catch(() => {})

  const previewPath = `/api/pdf-preview/${ticket}/${encodeURIComponent(filename)}`
  const isSecure = new URL(request.url).protocol === 'https:'
  const cookie = [
    `${cookieName}=${payload}`,
    `Path=/api/pdf-preview/${ticket}/`,
    'Max-Age=300',
    'HttpOnly',
    'SameSite=Strict',
    isSecure ? 'Secure' : '',
  ].filter(Boolean).join('; ')

  return new Response(null, {
    status: 303,
    headers: {
      Location: previewPath,
      'Set-Cookie': cookie,
      'Cache-Control': 'no-store',
    },
  })
}

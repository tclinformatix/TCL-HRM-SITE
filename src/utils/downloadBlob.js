/**
 * One place for "turn a fetch Response into a downloaded file".
 *
 * The Content-Disposition parse plus the createObjectURL → <a download> → click →
 * revokeObjectURL dance was duplicated in at least six page components, each with
 * slightly different filename fallback behaviour. This is that logic, once.
 *
 * Note the server must send `Access-Control-Expose-Headers: Content-Disposition`
 * or the browser hides the header from fetch() and every download falls back to
 * the default name.
 */

const FILENAME_PATTERN = /filename[^;=\n]*=((['"])(.*?)\2|[^;\n]*)/i

/** Pull the filename out of a Content-Disposition header. */
export const parseFilename = (contentDisposition, fallback = 'download') => {
  if (!contentDisposition) return fallback
  const match = String(contentDisposition).match(FILENAME_PATTERN)
  if (!match) return fallback
  const raw = (match[3] || match[1] || '').trim().replace(/^["']|["']$/g, '')
  if (!raw) return fallback
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

/** Save a blob to disk under `filename`. */
export const saveBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Give the browser a moment to start the download before releasing the URL.
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
}

/**
 * Download the body of a fetch Response, naming it from Content-Disposition.
 *
 * Reads a JSON error body when the response failed, so a 403 from a permission
 * check surfaces its real message instead of downloading a file full of the error.
 */
export const downloadBlobResponse = async (response, fallbackName = 'download') => {
  if (!response.ok) {
    let message = `Download failed (${response.status})`
    try {
      const body = await response.json()
      message = body.error || body.detail || message
    } catch {
      /* non-JSON error body — keep the status message */
    }
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  const blob = await response.blob()
  const filename = parseFilename(response.headers.get('content-disposition'), fallbackName)
  saveBlob(blob, filename)
  return filename
}

export default downloadBlobResponse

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

/** Pull the filename out of a Content-Disposition header (UTF-8 safe). */
export const getDownloadFilename = (response, fallbackName = 'download') => {
  const contentDisposition = response?.headers?.get('content-disposition') || ''
  const encodedMatch = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim().replace(/^['"]|['"]$/g, ''))
    } catch {
      return encodedMatch[1].trim().replace(/^['"]|['"]$/g, '')
    }
  }

  const filenameMatch = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  return (filenameMatch?.[1] || filenameMatch?.[2] || '').trim() || fallbackName
}

/** Pull the filename out of a Content-Disposition header (legacy wrapper). */
export const parseFilename = (contentDisposition, fallback = 'download') => {
  return getDownloadFilename({ headers: { get: () => contentDisposition } }, fallback)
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
  // Release the URL well after the download starts. Browsers that ask where to save
  // (Firefox, or Chrome with "Ask where to save") only read the blob once the user
  // picks a folder, and a URL revoked before that saves a UUID-named, empty file.
  window.setTimeout(() => window.URL.revokeObjectURL(url), 60000)
}

/**
 * Download the body of a fetch Response, naming it from Content-Disposition.
 *
 * Reads a JSON error body when the response failed, so a 403 from a permission
 * check surfaces its real message instead of downloading a file full of the error.
 *
 * A 202 is not a file. Endpoints whose report is rendered by a Celery worker answer
 * 202 with `{detail}` and deliver the real workbook later as a notification link, so
 * saving that body would hand the user a .xlsx containing a line of JSON. `response.ok`
 * is true for 202, so without this branch the failure is completely silent — the
 * browser downloads something, and it looks like the export worked.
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

  if (response.status === 202) {
    let detail = 'Your report is being generated. You will receive a notification when it is ready.'
    try {
      const body = await response.json()
      detail = body.detail || detail
    } catch {
      /* no body — keep the default message */
    }
    return { queued: true, detail }
  }

  const blob = await response.blob()
  const filename = getDownloadFilename(response, fallbackName)
  saveBlob(blob, filename)
  return filename
}

/**
 * Download a file directly from a URL.
 * Fetches the URL, reads the blob, extracts filename from Content-Disposition
 * (or fallbackName), triggers browser save, and falls back to anchor download if needed.
 *
 * @param {string} fileUrl - Remote or relative file URL
 * @param {object} [options]
 * @param {string} [options.fallbackName='download'] - Fallback filename
 * @returns {Promise<string>} downloaded filename
 */
export const downloadFileFromUrl = async (fileUrl, { fallbackName = 'download' } = {}) => {
  if (!fileUrl) return;

  const fallback = fallbackName || fileUrl.split('/').pop()?.split('?')[0] || 'download';

  try {
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch file (${response.status})`);
    }
    const blob = await response.blob();
    const filename = getDownloadFilename(response, fallback) || fallback;
    saveBlob(blob, filename);
    return filename;
  } catch (err) {
    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.setAttribute('download', fallback);
      link.setAttribute('target', '_self');
      document.body.appendChild(link);
      link.click();
      link.remove();
      return fallback;
    }
    throw err;
  }
};

export default downloadBlobResponse;


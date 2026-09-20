import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { getDownloadFilename, saveBlob } from '@/utils/downloadBlob'

const BASE = `${ERP_BASE_URL}/api/accounting/voucher-attachments`

const authHeader = () => ({ Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` })

const jsonOrThrow = async (response) => {
  if (response.status === 204) return null
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || body.detail || 'Request failed')
  return body
}

export const voucherAttachmentApi = {
  /** { results, max_attachments, max_file_size, allowed_extensions, voucher_status } */
  list: async (entryId) =>
    jsonOrThrow(await fetch(`${BASE}/?entry=${encodeURIComponent(entryId)}`, { headers: authHeader() })),

  /**
   * Upload files in one request. XHR rather than fetch so the page can show real upload
   * progress; onProgress receives 0–100.
   */
  upload: (entryId, files, { description = '', onProgress } = {}) =>
    new Promise((resolve, reject) => {
      const form = new FormData()
      form.append('entry', entryId)
      if (description) form.append('description', description)
      files.forEach((file) => form.append('files', file))

      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${BASE}/upload/`)
      Object.entries(authHeader()).forEach(([k, v]) => xhr.setRequestHeader(k, v))
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100))
      }
      xhr.onload = () => {
        let body = {}
        try { body = JSON.parse(xhr.responseText || '{}') } catch { /* non-JSON error page */ }
        if (xhr.status >= 200 && xhr.status < 300) resolve(body)
        else reject(new Error(body.error || body.detail || `Upload failed (${xhr.status})`))
      }
      xhr.onerror = () => reject(new Error('Upload failed — check your connection.'))
      xhr.send(form)
    }),

  /** The file as a Blob (for preview) plus the server's filename. */
  fetchFile: async (attachmentId, { inline = false } = {}) => {
    const response = await fetch(`${BASE}/${attachmentId}/download/${inline ? '?inline=1' : ''}`, {
      headers: authHeader(),
    })
    if (!response.ok) await jsonOrThrow(response)
    return { blob: await response.blob(), filename: getDownloadFilename(response, 'attachment') }
  },

  download: async (attachment) => {
    const { blob, filename } = await voucherAttachmentApi.fetchFile(attachment.id)
    saveBlob(blob, filename || attachment.original_name)
  },

  approve: async (attachmentId, note = '') =>
    jsonOrThrow(await fetch(`${BASE}/${attachmentId}/approve/`, {
      method: 'POST', headers: { ...authHeader(), 'Content-Type': 'application/json' }, body: JSON.stringify({ note }),
    })),

  reject: async (attachmentId, note) =>
    jsonOrThrow(await fetch(`${BASE}/${attachmentId}/reject/`, {
      method: 'POST', headers: { ...authHeader(), 'Content-Type': 'application/json' }, body: JSON.stringify({ note }),
    })),

  remove: async (attachmentId) =>
    jsonOrThrow(await fetch(`${BASE}/${attachmentId}/delete-attachment/`, {
      method: 'DELETE', headers: authHeader(),
    })),
}

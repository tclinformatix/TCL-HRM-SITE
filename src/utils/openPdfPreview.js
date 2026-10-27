'use client'

import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * Open a server-rendered PDF in a new browser tab.
 *
 * Two call shapes:
 *   openPdfPreview({ source: 'requisition', id })          named document export
 *   openPdfPreview({ path: '/api/.../pdf/', query })       filter-driven report
 *
 * It posts to the Next proxy rather than using a blob URL so the tab has a real
 * URL and the viewer's Download button saves the backend's filename
 * ({company_short}-{report}-{datetime}.pdf) instead of a UUID.
 */
export const openPdfPreview = ({ source, id, path, query }) => {
  const previewName = `pdf-preview-${Date.now()}`
  const newTab = window.open('', previewName)

  try {
    const token = secureTokenManager.getToken('access_token')
    if (!token) throw new Error('Authentication token is unavailable.')
    if (!path && !(source && id)) throw new Error('PDF preview information is unavailable.')

    const form = document.createElement('form')
    form.method = 'POST'
    form.action = '/api/pdf-preview'
    form.target = newTab ? previewName : '_blank'
    form.style.display = 'none'

    const fields = path
      ? { path, query: typeof query === 'string' ? query : new URLSearchParams(query || {}).toString(), token }
      : { source, id, token }

    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = String(value ?? '')
      form.appendChild(input)
    })

    document.body.appendChild(form)
    form.submit()
    document.body.removeChild(form)
  } catch (error) {
    if (newTab) newTab.close()
    throw error
  }
}

export default openPdfPreview

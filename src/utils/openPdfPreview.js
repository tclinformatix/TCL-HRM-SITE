'use client'

import { secureTokenManager } from '@/utils/secureTokenManager'

export const openPdfPreview = ({ source, id }) => {
  const previewName = `pdf-preview-${Date.now()}`
  const newTab = window.open('', previewName)

  try {
    const token = secureTokenManager.getToken('access_token')
    if (!token) throw new Error('Authentication token is unavailable.')
    if (!source || !id) throw new Error('PDF preview information is unavailable.')

    const form = document.createElement('form')
    form.method = 'POST'
    form.action = '/api/pdf-preview'
    form.target = newTab ? previewName : '_blank'
    form.style.display = 'none'

    const fields = {
      source,
      id,
      token,
    }

    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = String(value)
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

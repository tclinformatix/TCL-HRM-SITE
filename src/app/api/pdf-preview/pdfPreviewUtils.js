import { ERP_BASE_URL } from '@/components/utils/BaseURL'

export const getExportUrl = (source, id) => {
  const encodedId = encodeURIComponent(id)

  if (source === 'purchase-order') {
    return `${ERP_BASE_URL}/api/procurement/reports/purchase-order-export/pdf/?purchase_order_id=${encodedId}`
  }

  if (source === 'requisition') {
    return `${ERP_BASE_URL}/api/requisition-management/requisitions-export/pdf/?requisition_id=${encodedId}`
  }

  if (source === 'voucher') {
    return `${ERP_BASE_URL}/api/accounting/journal-entry/${encodedId}/export-journal-entry/`
  }

  return null
}

export const getDownloadFilename = (response) => {
  const contentDisposition = response.headers.get('content-disposition') || ''
  const encodedMatch = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim().replace(/^['"]|['"]$/g, ''))
    } catch {
      return encodedMatch[1].trim().replace(/^['"]|['"]$/g, '')
    }
  }

  const filenameMatch = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  return (filenameMatch?.[1] || filenameMatch?.[2] || '').trim()
}

export const sanitizeFilename = (filename) => {
  const safeName = String(filename || 'export.pdf')
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '-')
    .replace(/^\.+/, '')
    .trim()

  return safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName || 'export'}.pdf`
}

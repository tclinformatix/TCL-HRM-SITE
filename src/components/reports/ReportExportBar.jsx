'use client'

import { useState } from 'react'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { buildReportQuery } from '@/utils/reportApi'

/**
 * ReportExportBar — View PDF opens the server-rendered report in a new tab
 * through the preview proxy (so the viewer's Download button saves the backend
 * filename); Download Excel streams the formula-wired workbook.
 *
 * ``reportApi`` is whichever module's ``createReportApi(basePath)`` instance
 * is driving the hub (inventory, requisition, ...) — it supplies
 * ``reportPdfPath`` and ``downloadExcel`` for that module's base path.
 */
const ReportExportBar = ({ report, companyId, filters, disabled, canExport = true, reportApi }) => {
  const [busy, setBusy] = useState('')

  const handlePdf = () => {
    if (!companyId) return
    setBusy('pdf')
    try {
      openPdfPreview({
        path: reportApi.reportPdfPath(report.slug),
        query: buildReportQuery(companyId, filters),
      })
    } catch (error) {
      showToast(error.message || 'Failed to open the PDF report.', 'danger')
    } finally {
      setBusy('')
    }
  }

  const handleExcel = async () => {
    if (!companyId) return
    setBusy('excel')
    try {
      const { blob, filename } = await reportApi.downloadExcel(report.slug, companyId, filters)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      showToast(error.message || 'Failed to download the Excel report.', 'danger')
    } finally {
      setBusy('')
    }
  }

  if (!canExport) return null

  return (
    <div className="d-flex flex-nowrap align-items-center gap-2 report-export-bar">
      <AppButton
        variant="soft-danger"
        onClick={handlePdf}
        loading={busy === 'pdf'}
        disabled={disabled || Boolean(busy)}>
        <IconifyIcon icon="solar:file-text-broken" className="me-1" />
        View PDF
      </AppButton>
      <AppButton
        variant="soft-success"
        onClick={handleExcel}
        loading={busy === 'excel'}
        disabled={disabled || Boolean(busy)}>
        <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
        Download Excel
      </AppButton>
    </div>
  )
}

export default ReportExportBar

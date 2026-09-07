'use client'

import { useState } from 'react'
import RichActionDropdown from '@/components/ui/RichActionDropdown'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { buildReportQuery } from '@/utils/reportApi'
import {
  inventoryReportApi as defaultReportApi,
  reportPdfPath as defaultReportPdfPath,
} from '@/app/(admin)/inventory-management/inventory-reports/utils/inventoryReportApi'

/**
 * ExportButtons — a single "Export" dropdown (PDF / Excel) for a feature's own
 * list page, backed by a report engine's three endpoints (catalogue is not
 * required — see `@/utils/reportApi`'s `createReportApi`). Defaults to the
 * inventory-reports engine so existing callers (`slug`: 'uom' | 'item-category'
 * | 'item-subcategory' | 'item-master' | 'warehouse' | 'bin') keep working
 * unchanged; pass `reportApi` (e.g. `projectReportApi` from
 * `project-management/utils/projectReportApi.js`) to point this at a
 * different module's report engine. PDF opens in a new tab (A4 portrait);
 * Excel downloads a formula-wired workbook.
 */
const ExportButtons = ({
  slug, companyId, filters = {}, disabled = false, canExport = true, label = 'Export', icon = 'solar:download-minimalistic-broken', reportApi, style, className,
}) => {
  const [busy, setBusy] = useState('')
  const api = reportApi || defaultReportApi
  const pdfPath = reportApi ? reportApi.reportPdfPath : defaultReportPdfPath

  const handlePdf = () => {
    if (!companyId) return
    setBusy('pdf')
    try {
      openPdfPreview({
        path: pdfPath(slug),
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
      const { blob, filename } = await api.downloadExcel(slug, companyId, filters)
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

  const items = [
    {
      label: 'Export PDF',
      subtitle: 'Opens in a new tab (A4 portrait)',
      icon: 'solar:file-text-broken',
      iconVariant: 'danger',
      onClick: handlePdf,
      disabled: disabled || Boolean(busy) || !companyId,
      disabledReason: !companyId ? 'Select a company first' : undefined,
    },
    {
      label: 'Export Excel',
      subtitle: 'Downloads a formula-wired workbook',
      icon: 'solar:download-minimalistic-broken',
      iconVariant: 'success',
      onClick: handleExcel,
      disabled: disabled || Boolean(busy) || !companyId,
      disabledReason: !companyId ? 'Select a company first' : undefined,
    },
  ]

  return (
    <RichActionDropdown
      id={`export-actions-dropdown-${slug}`}
      label={label}
      icon={icon}
      variant="outline-primary"
      loading={Boolean(busy)}
      disabled={disabled}
      items={items}
      style={style}
      className={className}
    />
  )
}

export default ExportButtons

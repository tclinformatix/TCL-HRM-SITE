'use client'

import { useCallback, useState } from 'react'
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'
import { openPdfPreview } from '@/utils/openPdfPreview'

/**
 * Running one of the manifest's exports.
 *
 * The dashboard generates no files of its own. Every export entry names an
 * existing `report_engine` report which enforces its own `<domain>-reports x
 * export` permission and re-resolves company and location scope from the same
 * helpers the widget's provider used — so an export a caller may not run never
 * reaches the client at all. `Export.serialize` drops it from the manifest, and
 * every component below renders nothing rather than a button that 403s.
 *
 * This module exists because the same twenty lines — split the path, map the
 * params, open a PDF or save an Excel blob, hold a busy flag and a failure
 * message — were written out three times, in `WidgetExports`, in the HR reports
 * menu and (nearly) again for payroll. Three copies of a permission-adjacent code
 * path is three places for one of them to quietly stop matching the others.
 */

const isSet = (value) => value !== undefined && value !== null && value !== ''

/** Split '/api/x/reports/slug/' into the base path and slug `createReportApi` wants. */
export const splitPath = (path) => {
  const trimmed = String(path || '').replace(/\/+$/, '')
  const cut = trimmed.lastIndexOf('/')
  return { basePath: trimmed.slice(0, cut), slug: trimmed.slice(cut + 1) }
}

/**
 * Dashboard filters -> the report's parameter names, per the manifest's map.
 *
 * A mapped name may be an ARRAY, for a control that expands into several report
 * parameters; its filter value is then `{ from, to }` and the two are paired
 * positionally. `date_range` is the case. Before this existed, a tab's chosen
 * period had no entry in the map at all, so it was dropped here and the report
 * silently answered for its own default window — a 90-day commitment report
 * downloading from under a 6-month chart, neither of them saying so.
 */
export const mapParams = (filters, paramMap) =>
  Object.entries(paramMap || {}).reduce((out, [dashboardName, reportName]) => {
    const value = filters?.[dashboardName]
    if (Array.isArray(reportName)) {
      const parts = [value?.from, value?.to]
      reportName.forEach((name, index) => {
        if (isSet(parts[index])) out[name] = parts[index]
      })
      return out
    }
    if (isSet(value)) out[reportName] = value
    return out
  }, {})

/**
 * Which of a report's dropped filters the reader has actually set.
 *
 * `dropped_filters` is everything the report cannot accept; warning about one
 * nobody applied is noise, and noise is how a real warning stops being read.
 */
export const ignoredFilters = (entry, filters) =>
  (entry?.dropped_filters || []).filter((name) => {
    const value = filters?.[name]
    // A range is set when either end is; `Boolean({})` is true for an empty one
    // and would warn about a filter the user never touched.
    if (value && typeof value === 'object') return isSet(value.from) || isSet(value.to)
    return Boolean(value)
  })

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * `{ run, busy, failure, isBusy }` for a component that offers downloads.
 *
 * `run(entry, format, filters, extraParams)` — `extraParams` is for the two
 * RUN-level payroll reports, whose required `payroll_run_id` is not a dashboard
 * filter and so cannot come through `param_map`. It comes from the row the reader
 * clicked instead, which is the only place it honestly exists.
 *
 * `busy` is keyed by `path:format` so two formats of the same report, and two
 * rows offering the same report, each spin independently.
 */
export function useReportDownload() {
  const [busy, setBusy] = useState(null)
  const [failure, setFailure] = useState(null)

  const run = useCallback(async (entry, format, filters, extraParams = {}, busyKey = null) => {
    const { basePath, slug } = splitPath(entry.path)
    const params = { ...mapParams(filters, entry.param_map), ...extraParams }
    const baseUrl = entry.service === 'erp' ? ERP_BASE_URL : BaseURL
    const key = busyKey || `${entry.path}:${format}`

    setFailure(null)
    setBusy(key)
    try {
      if (format === 'pdf') {
        // Through the Next proxy, so the tab has a real URL and the viewer's own
        // Download button saves the backend's filename.
        openPdfPreview({ path: `${entry.path}pdf/`, query: params })
      } else {
        const api = createReportApi(basePath, { baseUrl })
        const { blob, filename } = await api.downloadExcel(slug, params.company_id, {
          ...params, company_id: undefined,
        })
        saveBlob(blob, filename)
      }
    } catch (error) {
      setFailure(error?.message || 'The download could not be started.')
    } finally {
      setBusy(null)
    }
  }, [])

  return {
    run,
    busy,
    failure,
    isBusy: useCallback((key) => busy === key, [busy]),
  }
}

export const FORMAT_LABEL = { pdf: 'PDF', excel: 'Excel' }
export const FORMAT_ICON = {
  pdf: 'solar:file-text-broken',
  excel: 'solar:file-download-broken',
}

export default useReportDownload

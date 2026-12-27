'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import { formatNumber } from '@/utils/numberFormatter'
import ReportSectionChart, { chartCanPlot } from './ReportSectionChart'

const CARD_COLORS = {
  primary: '#4E79A7',
  success: '#59A14F',
  danger: '#E15759',
  warning: '#F28E2B',
  info: '#76B7B2',
  muted: '#6c757d',
  secondary: '#8E7CC3',
}

// A name that isn't in the palette would reach CSS as an invalid colour and paint
// the card transparent — white text on white, which reads as a blank gap in the row.
const cardColor = (value) =>
  CARD_COLORS[value] || (/^(#|rgb|hsl)/.test(value || '') ? value : CARD_COLORS.primary)

const PAGE_SIZE = 25

// Grouped detail tables (see report_engine.sections.group_row / subtotal_row)
// interleave banner and subtotal markers with plain row dicts. A report that
// never emits one renders exactly as before — every helper below degrades to
// a no-op for a marker-free rows array.
const isGroupRow = (row) => Boolean(row) && row.__kind__ === '__group__'
const isSubtotalRow = (row) => Boolean(row) && row.__kind__ === '__subtotal__'
const isMarkerRow = (row) => isGroupRow(row) || isSubtotalRow(row)

/** Group label plus any small facts the report attached (status, priority, ...). */
const groupLabelText = (row) => {
  const meta = row.__meta__ || {}
  const parts = Object.entries(meta)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => `${key.replace(/_/g, ' ')}: ${value}`)
  return parts.length ? `${row.__label__}   —   ${parts.join('    ')}` : row.__label__

}

/** S/L numbering that restarts right after each group banner — mirrors the PDF/Excel renderers. */
const withSerials = (rows) => {
  let running = 0
  return rows.map((row) => {
    if (isGroupRow(row)) {
      running = 0
      return { row, serial: null }
    }
    if (isSubtotalRow(row)) return { row, serial: null }
    running += 1
    return { row, serial: running }
  })
}

/**
 * Paginate a grouped table by whole top-level (level 0) groups so a banner is
 * never orphaned from its rows, packing consecutive groups toward pageSize.
 */
const paginateGrouped = (decorated, pageSize) => {
  const chunks = []
  let current = []
  decorated.forEach((entry) => {
    if (isGroupRow(entry.row) && (entry.row.__level__ || 0) === 0 && current.length) {
      chunks.push(current)
      current = []
    }
    current.push(entry)
  })
  if (current.length) chunks.push(current)

  const pages = []
  let page = []
  let count = 0
  chunks.forEach((chunk) => {
    if (page.length && count + chunk.length > pageSize) {
      pages.push(page)
      page = []
      count = 0
    }
    page = page.concat(chunk)
    count += chunk.length
  })
  if (page.length) pages.push(page)
  return pages.length ? pages : [decorated]
}

/**
 * HRM says how many decimals its reports print (`preview.decimals`). ERP sends nothing
 * and prints three.
 */
const DEFAULT_DECIMALS = { money: 3, number: 3 }

const formatCell = (value, fmt, decimals = DEFAULT_DECIMALS) => {
  if (value === null || value === undefined || value === '') return '—'
  // Both bounds must be given: formatNumber defaults minimumFractionDigits to 3,
  // and Intl throws when the minimum exceeds the maximum.
  if (fmt === 'int') return formatNumber(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  if (fmt === 'number' || fmt === 'money') {
    const places = decimals[fmt] ?? DEFAULT_DECIMALS[fmt]
    return formatNumber(value, { minimumFractionDigits: places, maximumFractionDigits: places })
  }
  if (fmt === 'percent') return `${formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
  if (fmt === 'date') {
    const str = String(value).trim()
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
    const parsed = match
      ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      : new Date(str)
    return Number.isNaN(parsed.getTime()) ? String(value)
      : parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  return String(value)
}

const alignClass = (align) => (align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start')

/**
 * A paged detail table arrives with one page of rows, so its totals must come from
 * the server (`resolved_totals`, worked out over the whole report). Everything else
 * has all its rows here: sum a 'sum' sentinel the same way the PDF does.
 */
const resolveTotals = ({ totals, resolved_totals: serverTotals }, rows) => {
  if (serverTotals) return serverTotals
  const plainRows = rows.filter((row) => !isMarkerRow(row))
  const resolved = {}
  Object.entries(totals || {}).forEach(([key, spec]) => {
    resolved[key] = spec === 'sum'
      ? plainRows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0)
      : spec
  })
  return resolved
}

const SectionTable = ({
  section, decimals, serial = false, paginate = false,
  serverPaginate = false, page: serverPage = 1, pageCount: serverPageCount = 1,
  totalCount: serverTotalCount = 0, pageSize: serverPageSize = PAGE_SIZE, onPageChange,
}) => {
  const [localPage, setLocalPage] = useState(1)
  const rows = section.rows || []
  const columns = section.columns || []
  const grouped = Boolean(section.grouped) || rows.some(isMarkerRow)
  const totals = useMemo(() => resolveTotals(section, rows), [section, rows])
  // The PDF/Excel renderers derive the share column themselves; do the same here
  // rather than shipping a redundant field in the preview payload.
  const shareTotal = useMemo(() => (
    section.share_column
      ? rows.filter((row) => !isMarkerRow(row))
          .reduce((sum, row) => sum + (Number(row[section.share_column]) || 0), 0)
      : 0
  ), [section.share_column, rows])
  const shareOf = (row) => (
    shareTotal ? ((Number(row[section.share_column]) || 0) / shareTotal) * 100 : 0
  )

  const decorated = useMemo(() => withSerials(rows), [rows])

  // Local (client-side) pagination — used for breakdown tables, and as the
  // pre-server-pagination fallback for a table section with no `serverPaginate`.
  const localPages = useMemo(
    () => (paginate && !serverPaginate && grouped ? paginateGrouped(decorated, PAGE_SIZE) : null),
    [paginate, serverPaginate, grouped, decorated],
  )
  const localPageCount = paginate
    ? (localPages ? localPages.length : Math.max(1, Math.ceil(rows.length / PAGE_SIZE)))
    : 1

  // Server-paginated: `rows` IS the current page already (whole groups, if
  // grouped) — never sliced again here, just rendered as given. The pager UI
  // is driven by the page/count props the backend returned alongside `sections`.
  const current = serverPaginate ? serverPage : Math.min(localPage, localPageCount)
  const pageCount = serverPaginate ? serverPageCount : localPageCount
  const pages = serverPaginate ? (grouped ? true : null) : localPages
  const visible = serverPaginate
    ? decorated
    : (localPages ? localPages[current - 1] || [] : decorated.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE))
  const offset = serverPaginate
    ? (current - 1) * serverPageSize
    : (paginate && !localPages ? (current - 1) * PAGE_SIZE : 0)
  // `decorated` numbers the rows that are here. A server page of a flat table is a slice of
  // the report, so it carries on from the pages before; a grouped one restarts per group.
  const serialOffset = serverPaginate && !grouped ? offset : 0
  const rowsTotal = serverPaginate ? serverTotalCount : rows.length
  const visibleCount = serverPaginate
    ? serverTotalCount
    : (localPages ? localPages.reduce((sum, p) => sum + p.length, 0) : rows.length)
  const setPage = serverPaginate ? (next) => onPageChange && onPageChange(next) : setLocalPage

  if (!rows.length) {
    return <div className="text-center text-muted py-4">No records match the selected filters.</div>
  }

  const spanCount = ((serial ? 1 : 0) + columns.length) > 1 ? 2 : 1
  const remainingColumns = serial ? columns.slice(spanCount - 1) : columns.slice(spanCount)

  return (
    <>
      <div className="table-responsive">
        <Table className="table-sm align-middle mb-0 report-preview-table" hover>
          <thead>
            <tr className="text-white" style={{ background: '#4E79A7' }}>
              {serial && <th className="text-center text-white" style={{ width: 56 }}>S/L</th>}
              {columns.map((col) => (
                <th key={col.key} className={`text-white ${alignClass(col.align)}`}>{col.label}</th>
              ))}
              {section.share_column && <th className="text-white text-end">Share</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ row, serial: rowSerial }, index) => {
              if (isGroupRow(row)) {
                const level = row.__level__ || 0
                const totalCols = (serial ? 1 : 0) + columns.length + (section.share_column ? 1 : 0)
                return (
                  <tr key={index} className="report-preview-group-row" data-level={level} style={level === 0 ? { background: '#4E79A7' } : undefined}>
                    <td colSpan={totalCols} className="fw-bold" style={{ color: level === 0 ? '#fff' : undefined }}>
                      {groupLabelText(row)}
                    </td>
                  </tr>
                )
              }
              if (isSubtotalRow(row)) {
                return (
                  <tr key={index} className={`fw-bold report-preview-subtotal-row ${row.__grand__ ? 'is-grand' : ''}`}>
                    <td colSpan={spanCount}>{row.__label__ || 'Total'}</td>
                    {remainingColumns.map((col) => (
                      <td key={col.key} className={alignClass(col.align)}>
                        {col.key in row
                          ? <span className="font-monospace">{formatCell(row[col.key], col.fmt, decimals)}</span>
                          : ''}
                      </td>
                    ))}
                    {section.share_column && <td />}
                  </tr>
                )
              }
              return (
                <tr key={index}>
                  {serial && <td className="text-center text-muted">{rowSerial + serialOffset}</td>}
                  {columns.map((col) => (
                    <td key={col.key} className={alignClass(col.align)}>
                      {col.fmt === 'number' || col.fmt === 'money' || col.fmt === 'int' || col.fmt === 'percent' ? (
                        <span className="font-monospace">{formatCell(row[col.key], col.fmt, decimals)}</span>
                      ) : (
                        formatCell(row[col.key], col.fmt)
                      )}
                    </td>
                  ))}
                  {section.share_column && (
                    <td className="text-end font-monospace">{formatCell(shareOf(row), 'percent')}</td>
                  )}
                </tr>
              )
            })}
          </tbody>
          {Object.keys(totals).length > 0 && (
            <tfoot>
              <tr className="fw-bold report-preview-total-row">
                {serial && <td className="text-center fw-bold">Total</td>}
                {columns.map((col, index) => (
                  <td key={col.key} className={alignClass(col.align)}>
                    {!serial && index === 0
                      ? 'Total'
                      : col.key in totals ? <span className="font-monospace">{formatCell(totals[col.key], col.fmt, decimals)}</span>
                        : ''}
                  </td>
                ))}
                {section.share_column && <td />}
              </tr>
            </tfoot>
          )}
        </Table>
      </div>
      <style>{`
        /* Report Preview Table (Light Mode Defaults) */
        .report-preview-table tfoot tr,
        .report-preview-total-row {
          background-color: #D9E2F3 !important;
          color: #1e293b !important;
          border-top: 2px solid #4E79A7 !important;
        }
        .report-preview-table tfoot td,
        .report-preview-total-row td {
          background-color: transparent !important;
          color: inherit !important;
        }

        .report-preview-subtotal-row {
          background-color: #D9E2F3 !important;
          color: #1e293b !important;
        }
        .report-preview-subtotal-row.is-grand {
          background-color: #B7C9E8 !important;
        }
        .report-preview-subtotal-row td {
          background-color: transparent !important;
          color: inherit !important;
        }

        .report-preview-group-row[data-level='1'] {
          background-color: #CFE2F3 !important;
          color: #1e293b !important;
        }
        .report-preview-group-row[data-level='2'] {
          background-color: #F1F3F5 !important;
          color: #1e293b !important;
        }
        .report-preview-group-row td {
          color: inherit !important;
        }

        /* Report Preview Table (Dark Mode Overrides) */
        html[data-bs-theme='dark'] .report-preview-table tfoot tr,
        html[data-bs-theme='dark'] .report-preview-total-row {
          background-color: rgba(78, 121, 167, 0.3) !important;
          color: #f8fafc !important;
          border-top: 2px solid #4E79A7 !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
        }
        html[data-bs-theme='dark'] .report-preview-table tfoot td,
        html[data-bs-theme='dark'] .report-preview-total-row td {
          background-color: transparent !important;
          color: #f8fafc !important;
        }

        html[data-bs-theme='dark'] .report-preview-subtotal-row {
          background-color: rgba(78, 121, 167, 0.22) !important;
          color: #f8fafc !important;
        }
        html[data-bs-theme='dark'] .report-preview-subtotal-row.is-grand {
          background-color: rgba(78, 121, 167, 0.38) !important;
          border-top: 1px solid #4E79A7 !important;
        }
        html[data-bs-theme='dark'] .report-preview-subtotal-row td {
          background-color: transparent !important;
          color: #f8fafc !important;
        }

        html[data-bs-theme='dark'] .report-preview-group-row[data-level='1'] {
          background-color: rgba(78, 121, 167, 0.25) !important;
          color: #f8fafc !important;
        }
        html[data-bs-theme='dark'] .report-preview-group-row[data-level='1'] td {
          color: #f8fafc !important;
        }

        html[data-bs-theme='dark'] .report-preview-group-row[data-level='2'] {
          background-color: rgba(78, 121, 167, 0.15) !important;
          color: #e2e8f0 !important;
        }
        html[data-bs-theme='dark'] .report-preview-group-row[data-level='2'] td {
          color: #e2e8f0 !important;
        }
      `}</style>
      {paginate && pageCount > 1 && (
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 px-2 py-2 border-top">
          <span className="text-muted fs-13">
            {pages ? (
              // Grouped tables paginate by whole top-level groups, so a flat row
              // range would be misleading — show the group page and its row count.
              <>Page {current} of {pageCount} ({formatNumber(visible.length, { minimumFractionDigits: 0, maximumFractionDigits: 0 })} rows
                of {formatNumber(visibleCount, { minimumFractionDigits: 0, maximumFractionDigits: 0 })})</>
            ) : (
              <>Showing {offset + 1}–{offset + visible.length} of{' '}
                {formatNumber(rowsTotal, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</>
            )}
          </span>
          <div className="d-flex gap-1">
            <AppButton variant="outline-secondary" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>
              <IconifyIcon icon="solar:alt-arrow-left-broken" />
            </AppButton>
            <span className="px-2 align-self-center fs-13">{current} / {pageCount}</span>
            <AppButton variant="outline-secondary" size="sm" disabled={current === pageCount} onClick={() => setPage(current + 1)}>
              <IconifyIcon icon="solar:alt-arrow-right-broken" />
            </AppButton>
          </div>
        </div>
      )}
    </>
  )
}

/**
 * ReportPreview — renders the very same section spec the PDF and Excel exports
 * are built from, so what a user checks on screen is what they download.
 */
const ReportPreview = ({ preview, onPageChange }) => {
  if (!preview) return null
  const sections = preview.sections || []
  const decimals = { ...DEFAULT_DECIMALS, ...preview.decimals }

  // Keyed by identity rather than by position: two different reports can both
  // have, say, a breakdown at index 2, and reusing one component across them
  // hands ApexCharts a chart of a different shape to update in place.
  const sectionKey = (section, index) =>
    `${preview.file_name || ''}-${index}-${section.kind}-${section.header || ''}`

  // The backend paginates only the first `table`-kind section (the detail
  // table) — every report has exactly one, so this just tracks whether we've
  // already rendered it.
  let detailTableSeen = false

  return (
    <div className="d-flex flex-column gap-3">
      {sections.map((section, index) => {
        if (section.kind === 'cards') {
          const items = section.items || []
          const isOdd = items.length % 2 === 1
          return (
            // Responsive 2-up CSS grid on mobile (with odd final tile spanning full row)
            // and auto-fit balanced columns from sm upward.
            <div key={sectionKey(section, index)} className="report-summary-grid">
              {items.map((item, i) => {
                const isOddLast = isOdd && i === items.length - 1
                return (
                  <div
                    key={i}
                    className={`rounded-3 p-2 p-sm-3 text-white min-w-0 d-flex flex-column justify-content-between ${isOddLast ? 'report-summary-tile-span-xs' : ''}`}
                    style={{ background: cardColor(item.color) }}>
                    <div className="fs-12 opacity-75 text-break">{item.label}</div>
                    <div className="fw-bold font-monospace text-break mt-1" style={{ fontSize: 'clamp(0.95rem, 3.4vw, 1.25rem)' }}>{item.value}</div>
                  </div>
                )
              })}
            </div>
          )
        }

        if (section.kind === 'info') {
          const entries = Object.entries(section.data || {})
          return (
            <Card key={sectionKey(section, index)} className="border shadow-none mb-0">
              <CardBody className="p-2 p-sm-3">
                <div className="fw-bold text-body mb-2">{section.header}</div>
                <Row className="g-2 g-sm-3">
                  {entries.map(([key, value]) => (
                    <Col key={key} xs={6} sm={6} lg={4}>
                      <div className="d-flex flex-column min-w-0">
                        <span className="text-muted text-capitalize fs-11 fw-medium">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span className="fw-semibold text-body text-break fs-13">{value ?? '—'}</span>
                      </div>
                    </Col>
                  ))}
                </Row>
              </CardBody>
            </Card>
          )
        }

        if (section.kind === 'breakdown') {
          // An all-zero breakdown (no advances yet, nothing overdue) charts to nothing:
          // showing the empty plot area leaves half the card blank, so drop it.
          // `value_column` for a single series; stacked / grouped bars leave it null
          // and name their columns in `series` instead.
          const chartKeys = section.chart?.value_column
            ? [section.chart.value_column]
            : (section.chart?.series || []).map((entry) => (Array.isArray(entry) ? entry[0] : entry?.[0]))
          const chartHasData = chartKeys.length > 0 && (section.rows || []).some(
            (row) => chartKeys.some((key) => Math.abs(Number(row?.[key] ?? 0)) > 0))
          const hasChart = Boolean(section.chart) && (section.rows || []).length > 0 && chartHasData
            && chartCanPlot(section)
          return (
            <Card key={sectionKey(section, index)} className="border shadow-none mb-0">
              <CardBody className="p-2 p-sm-3">
                <div className="fw-bold text-body mb-2">{section.header}</div>
                {/* Top-aligned, not centred: a breakdown table runs far taller
                    than its chart, and centring left the chart floating in the
                    middle of a column of whitespace. */}
                <Row className="g-3 align-items-start">
                  {hasChart && (
                    <Col xs={12} lg={5} className="min-w-0">
                      <ReportSectionChart section={section} height={280} decimals={decimals.money} />
                    </Col>
                  )}
                  <Col xs={12} lg={hasChart ? 7 : 12} className="min-w-0">
                    <SectionTable section={section} decimals={decimals} />
                  </Col>
                </Row>
              </CardBody>
            </Card>
          )
        }

        if (section.kind === 'table') {
          const isDetailTable = !detailTableSeen
          detailTableSeen = true
          const serverPaginate = isDetailTable && preview.page !== undefined
          return (
            <Card key={sectionKey(section, index)} className="border shadow-none mb-0">
              <CardBody className="p-0">
                <div className="fw-bold text-body px-2 px-sm-3 pt-2 pt-sm-3 pb-2">{section.header}</div>
                <SectionTable
                  section={section}
                  decimals={decimals}
                  serial={section.serial !== false}
                  paginate
                  serverPaginate={serverPaginate}
                  page={preview.page}
                  pageCount={preview.total_pages}
                  totalCount={preview.total_count}
                  pageSize={preview.page_size}
                  onPageChange={onPageChange}
                />
              </CardBody>
            </Card>
          )
        }

        if (section.kind === 'note') {
          return (
            <div key={sectionKey(section, index)} className="bg-body-tertiary border rounded-3 p-2 p-sm-3 mb-0">
              <div className="d-flex align-items-center gap-2 mb-1">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-18 text-primary flex-shrink-0" />
                {section.header && <div className="fw-semibold text-body">{section.header}</div>}
              </div>
              <div className="text-muted fs-13 text-break" style={{ lineHeight: 1.5 }}>{section.text}</div>
            </div>
          )
        }

        return null
      })}
    </div>
  )
}

export default ReportPreview

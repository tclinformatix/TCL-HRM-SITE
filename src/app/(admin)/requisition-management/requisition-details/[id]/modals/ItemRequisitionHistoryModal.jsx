'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useMemo, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Alert, Form, Modal, Spinner } from 'react-bootstrap'
import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { formatAmount } from '@/utils/numberFormatter'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import AppButton from '@/components/ui/AppButton'
import { useItemRequisitionHistoryTableConfig } from '../hooks/useItemRequisitionHistoryTableConfig'
import { detailsApi } from '../utils/detailsApi'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const API_BASE = ERP_BASE_URL

// Shared donut palette (kept in sync with the PDF report palette).
const CHART_PALETTE = ['#4E79A7', '#59A14F', '#E15759', '#F28E2B', '#B07AA1', '#76B7B2', '#EDC948', '#9C755F', '#FF9DA7']

const getHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

const handleResponse = async (res) => {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || body.detail || 'API request failed')
  }
  return res.json()
}

const fetchByParams = (params = {}) => {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v != null && v !== '') qs.set(k, String(v)) })
  return fetch(
    `${API_BASE}/api/requisition-management/requisition-management-utils/fetch-by-params/?${qs}`,
    { headers: getHeaders() },
  ).then(handleResponse)
}

const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalData: 0 }
const EMPTY_SUMMARY = {
  total_quantity: 0,
total_amount: 0,
requisition_count: 0,
unit_symbol: '',
  by_status: [],
by_project_work: [],
}
const EMPTY_FACETS = { statuses: [], project_works: [], boq_items: [], budget_items: [] }
const PAGE_SIZE = 10

// ── Stat card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, icon, color }) => (
  <div className="flex-fill">
    <div className="d-flex align-items-center gap-3 rounded-3 p-3 h-100" style={{ backgroundColor: `${color}14`, border: `1px solid ${color}33` }}>
      <div className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
        style={{ width: 44, height: 44, backgroundColor: color }}>
        <IconifyIcon icon={icon} className="fs-22 text-white" />
      </div>
      <div className="min-w-0">
        <div className="text-muted small text-uppercase" style={{ letterSpacing: '0.04em', fontSize: '0.68rem' }}>{label}</div>
        <div className="fw-bold fs-18 text-dark text-truncate">{value}</div>
        {sub && <div className="text-muted small">{sub}</div>}
      </div>
    </div>
  </div>
)

// ── Component ──────────────────────────────────────────────────────────────────
const ItemRequisitionHistoryModal = ({
  show,
  onHide,
  item_id,
  project_code,
}) => {
  const router = useRouter()

  const makeInitialFilters = () => ({
    status: '', project_work: '', boq_item: '', budget_item: '', date_from: '', date_to: '',
  })

  const [filters, setFilters] = useState(makeInitialFilters)
  const [page, setPage] = useState(1)

  const [data, setData] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [fetchError, setFetchError] = useState('')

  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [facets, setFacets] = useState(EMPTY_FACETS)
  const [summaryLoading, setSummaryLoading] = useState(false)

  const [exporting, setExporting] = useState('') // '' | 'pdf' | 'excel'

  const setFilter = (key, val) => {
    setFilters((f) => ({ ...f, [key]: val }))
    setPage(1)
  }

  // ── Build query params — defaults to item + project (all occurrences) ──────
  const baseParams = useMemo(() => {
    const p = {}
    if (item_id) p.item_id = item_id
    if (project_code) p.project_code = project_code
    if (filters.status) p.status = filters.status
    if (filters.project_work) p.project_work_id = filters.project_work
    if (filters.boq_item) p.boq_header_line_item_id = filters.boq_item
    if (filters.budget_item) p.budgeting_line_item_id = filters.budget_item
    if (filters.date_from) p.date_from = filters.date_from
    if (filters.date_to) p.date_to = filters.date_to
    return p
  }, [item_id, project_code, filters])

  // ── Reset when opened ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!show) return
    setFilters(makeInitialFilters())
    setPage(1)
    setData([])
    setPagination(EMPTY_PAGINATION)
    setSummary(EMPTY_SUMMARY)
    setFetchError('')
  }, [show, item_id, project_code])

  // ── Fetch table page ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!show) return
    let cancelled = false
    setTableLoading(true)
    setFetchError('')
    fetchByParams({ ...baseParams, page, page_size: PAGE_SIZE })
      .then((result) => {
        if (cancelled) return
        const pg = result.pagination || {}
        setData(result.results || [])
        setPagination({
          currentPage: pg.current_page ?? 1,
          totalPage: pg.total_pages ?? 1,
          previousPage: pg.previous_page ?? null,
          nextPage: pg.next_page ?? null,
          totalData: pg.total_count ?? 0,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setData([])
        let msg = err?.message || 'Failed to load requisitions.'
        try { const parsed = JSON.parse(msg); if (Array.isArray(parsed)) msg = parsed.join(' ') } catch { /* keep */ }
        setFetchError(msg)
      })
      .finally(() => { if (!cancelled) setTableLoading(false) })
    return () => { cancelled = true }
  }, [show, baseParams, page])

  // ── Fetch summary + facets ─────────────────────────────────────────────────
  useEffect(() => {
    if (!show) return
    let cancelled = false
    setSummaryLoading(true)
    detailsApi.fetchItemHistorySummary(baseParams)
      .then((res) => {
        if (cancelled) return
        setSummary({ ...EMPTY_SUMMARY, ...(res.summary || {}) })
        // Facets are item+project scoped (stable); only set when populated.
        if (res.facets) setFacets((prev) => ({ ...EMPTY_FACETS, ...res.facets }))
      })
      .catch(() => { if (!cancelled) setSummary(EMPTY_SUMMARY) })
      .finally(() => { if (!cancelled) setSummaryLoading(false) })
    return () => { cancelled = true }
  }, [show, baseParams])

  const handleClearFilters = () => {
    setFilters(makeInitialFilters())
    setPage(1)
  }

  const hasActiveFilters = !!(
    filters.status || filters.project_work || filters.boq_item ||
    filters.budget_item || filters.date_from || filters.date_to
  )

  // ── Facet dropdown option shaping ──────────────────────────────────────────
  const statusOptions = facets.statuses || []
  const projectWorkOptions = useMemo(
    () => (facets.project_works || []).map((o) => ({ ...o, display_label: o.label })),
    [facets.project_works],
  )
  const boqItemOptions = useMemo(
    () => (facets.boq_items || []).map((o) => ({ ...o, display_label: o.label })),
    [facets.boq_items],
  )
  const budgetItemOptions = useMemo(
    () => (facets.budget_items || []).map((o) => ({ ...o, display_label: o.label })),
    [facets.budget_items],
  )

  // Item+project-scoped facets are empty only when this item is never budgeted
  // (general-only) → hide all budget-related filters, the project-work chart, and
  // the Project Work / BOQ Item / Budgeting Item columns.
  const hasBudgetContext = useMemo(
    () =>
      (facets.project_works?.length || 0) > 0 ||
      (facets.boq_items?.length || 0) > 0 ||
      (facets.budget_items?.length || 0) > 0,
    [facets.project_works, facets.boq_items, facets.budget_items],
  )

  // ── Charts ─────────────────────────────────────────────────────────────────
  const donutOptions = (labels) => ({
    chart: { type: 'donut' },
    labels,
    colors: CHART_PALETTE,
    legend: { position: 'bottom', fontSize: '11px' },
    dataLabels: { enabled: true, formatter: (val) => `${Number(val).toFixed(0)}%` },
    stroke: { width: 1, colors: ['#fff'] },
    tooltip: { y: { formatter: (val) => formatAmount(val) } },
    plotOptions: { pie: { donut: { size: '62%' } } },
    noData: { text: 'No data' },
  })

  const statusChart = useMemo(() => {
    const rows = (summary.by_status || []).filter((r) => Number(r.amount) > 0)
    return { series: rows.map((r) => Number(r.amount || 0)), options: donutOptions(rows.map((r) => r.label)) }
  }, [summary.by_status]) // eslint-disable-line react-hooks/exhaustive-deps

  const projectWorkChart = useMemo(() => {
    const rows = (summary.by_project_work || []).filter((r) => Number(r.amount) > 0)
    return { series: rows.map((r) => Number(r.amount || 0)), options: donutOptions(rows.map((r) => r.name)) }
  }, [summary.by_project_work]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Table config + row click ───────────────────────────────────────────────
  const { columns } = useItemRequisitionHistoryTableConfig(hasBudgetContext)

  const handleRowClick = useCallback((row) => {
    const requisitionId = row.requisition
    if (requisitionId) router.push(`/requisition-management/requisition-details/${requisitionId}`)
  }, [router])

  const unit = summary.unit_symbol || ''
  const footerCells = data.length > 0 ? [
    // colSpan covers the S/L + Requisition No (+ the 3 budget columns when shown).
    { content: <span className="fw-bold">Grand Total</span>, colSpan: hasBudgetContext ? 5 : 2, align: 'end' },
    { content: <span className="fw-bold">{formatAmount(summary.total_quantity)} {unit && <small className="text-muted">({unit})</small>}</span>, align: 'end' },
    { content: '', align: 'end' },
    { content: <span className="fw-bold font-monospace">{formatAmount(summary.total_amount)}</span>, align: 'end' },
    { content: '', align: 'center' },
  ] : null

  // ── Exports ────────────────────────────────────────────────────────────────
  const handleViewPdf = async () => {
    setExporting('pdf')
    setFetchError('')
    try {
      const blob = await detailsApi.exportItemHistoryPdf(baseParams)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (e) {
      setFetchError(e?.message || 'Failed to open PDF report.')
    } finally { setExporting('') }
  }

  const handleDownloadExcel = async () => {
    setExporting('excel')
    setFetchError('')
    try {
      const blob = await detailsApi.exportItemHistoryExcel(baseParams)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Item-Requisition-History-${project_code || ''}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setFetchError(e?.message || 'Failed to download Excel report.')
    } finally { setExporting('') }
  }

  const noExportData = pagination.totalData === 0

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:history-broken" className="text-primary" />
          Item Requisition History
          {summary.item_name && <span className="text-muted fs-14 fw-normal">— {summary.item_name}</span>}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* ── Highlighted summary (TOP) ───────────────────────────────────── */}
        <div className="d-flex flex-column flex-md-row gap-3 mb-3">
          <StatCard
            label="Total Quantity"
            value={<>{formatAmount(summary.total_quantity)} {unit && <small className="text-muted fs-14">{unit}</small>}</>}
            icon="solar:box-broken" color="#4E79A7"
          />
          <StatCard
            label="Total Amount"
            value={formatAmount(summary.total_amount)}
            icon="solar:wallet-money-broken" color="#59A14F"
          />
          <StatCard
            label="Requisitions"
            value={summary.requisition_count ?? 0}
            sub={`${pagination.totalData} line record${pagination.totalData !== 1 ? 's' : ''}`}
            icon="solar:clipboard-list-broken" color="#B07AA1"
          />
        </div>

        {/* ── Charts ──────────────────────────────────────────────────────── */}
        <div className="row g-3 mb-3">
          <div className={hasBudgetContext ? 'col-md-6' : 'col-md-12'}>
            <div className="border rounded-3 p-3 h-100">
              <div className="fw-semibold small text-dark mb-1">By Status <span className="text-muted fw-normal">(amount share)</span></div>
              {statusChart.series.length > 0
                ? <ReactApexChart options={statusChart.options} series={statusChart.series} type="donut" height={230} />
                : <div className="text-center text-muted py-5 small">No data</div>}
            </div>
          </div>
          {/* By Project Work is meaningless for general-only items → hidden. */}
          {hasBudgetContext && (
            <div className="col-md-6">
              <div className="border rounded-3 p-3 h-100">
                <div className="fw-semibold small text-dark mb-1">By Project Work <span className="text-muted fw-normal">(amount share)</span></div>
                {projectWorkChart.series.length > 0
                  ? <ReactApexChart options={projectWorkChart.options} series={projectWorkChart.series} type="donut" height={230} />
                  : <div className="text-center text-muted py-5 small">No data</div>}
              </div>
            </div>
          )}
        </div>

        {/* ── Filters ─────────────────────────────────────────────────────── */}
        <div className="border rounded p-3 mb-3 bg-light-subtle">
          <div className="row g-2">
            <div className="col-lg-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Status</Form.Label>
                <Form.Select className="py-2" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
                  <option value="">All Statuses</option>
                  {statusOptions.map((s) => (<option key={s.value} value={s.value}>{s.label}</option>))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* Budget filters are only relevant for items with budgeted history. */}
            {hasBudgetContext && (
              <>
                <div className="col-lg-4">
                  <Form.Group>
                    <Form.Label className="fw-medium small mb-1">Project Work</Form.Label>
                    <UniversalSearchableDropdown
                      options={projectWorkOptions}
                      value={filters.project_work}
                      onChange={(e) => setFilter('project_work', e.target.value)}
                      valueKey="value" labelKey="display_label"
                      placeholder="All project works" showIcon={false}
                    />
                  </Form.Group>
                </div>

                <div className="col-lg-4">
                  <Form.Group>
                    <Form.Label className="fw-medium small mb-1">BOQ Item</Form.Label>
                    <UniversalSearchableDropdown
                      options={boqItemOptions}
                      value={filters.boq_item}
                      onChange={(e) => setFilter('boq_item', e.target.value)}
                      valueKey="value" labelKey="display_label"
                      placeholder="All BOQ items" showIcon={false}
                    />
                  </Form.Group>
                </div>

                <div className="col-lg-4">
                  <Form.Group>
                    <Form.Label className="fw-medium small mb-1">Budget Item</Form.Label>
                    <UniversalSearchableDropdown
                      options={budgetItemOptions}
                      value={filters.budget_item}
                      onChange={(e) => setFilter('budget_item', e.target.value)}
                      valueKey="value" labelKey="display_label"
                      placeholder="All budget items" showIcon={false}
                    />
                  </Form.Group>
                </div>
              </>
            )}

            <div className="col-lg-4 col-xl-2">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Date From</Form.Label>
                <UniversalDatePicker type="date" className="py-2" value={filters.date_from} onChange={(e) => setFilter('date_from', e.target.value)} />
              </Form.Group>
            </div>

            <div className="col-lg-4 col-xl-2">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Date To</Form.Label>
                <UniversalDatePicker type="date" className="py-2" value={filters.date_to} onChange={(e) => setFilter('date_to', e.target.value)} />
              </Form.Group>
            </div>

            <div className="col-lg-4 d-flex align-items-end">
              <AppButton variant="outline-secondary" onClick={handleClearFilters} disabled={!hasActiveFilters} className="w-100 py-2">
                Clear Filters
              </AppButton>
            </div>
          </div>
        </div>

        {fetchError && (
          <Alert variant="danger" dismissible onClose={() => setFetchError('')} className="mb-3 py-2">
            {fetchError}
          </Alert>
        )}

        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="small text-muted">
            {pagination.totalData} record{pagination.totalData !== 1 ? 's' : ''} found
            {summaryLoading && <Spinner size="sm" className="ms-2" />}
          </div>
        </div>

        <TableView
          data={data}
          columns={columns}
          loading={tableLoading}
          bordered
          emptyText="No requisitions found for this item."
          srStartsFrom={(pagination.currentPage - 1) * PAGE_SIZE}
          onRowClick={handleRowClick}
          footerCells={footerCells}
        />

        <div className="mt-2">
          <PaginationBar info={pagination} onPage={setPage} pageSize={PAGE_SIZE} />
        </div>
      </Modal.Body>

      <Modal.Footer className="d-flex justify-content-between">
        <div className="d-flex gap-2">
          <AppButton variant="soft-danger" onClick={handleViewPdf} disabled={noExportData || exporting === 'pdf'}>
            {exporting === 'pdf' ? <Spinner size="sm" /> : <IconifyIcon icon="solar:file-text-broken" className="me-1" />}
            View PDF
          </AppButton>
          <AppButton variant="soft-success" onClick={handleDownloadExcel} disabled={noExportData || exporting === 'excel'}>
            {exporting === 'excel' ? <Spinner size="sm" /> : <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />}
            Download Excel
          </AppButton>
        </div>
        <AppButton variant="light" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ItemRequisitionHistoryModal

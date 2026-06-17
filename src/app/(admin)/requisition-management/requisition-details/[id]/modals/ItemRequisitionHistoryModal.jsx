'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Form, Modal } from 'react-bootstrap'
import { ERP_BASE_URL } from '@/components/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import AppButton from '@/components/AppButton'
import { useItemRequisitionHistoryTableConfig } from '../hooks/useItemRequisitionHistoryTableConfig'

const API_BASE = ERP_BASE_URL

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

const historyApi = {
  fetchByParams: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v != null && v !== '') qs.set(k, String(v)) })
    return fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/fetch-by-params/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
  },

  getItemTypes: async () => {
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/requisition-item-types/`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  getProjectWorks: async (projectCode) => {
    if (!projectCode) return []
    const qs = new URLSearchParams({ project: projectCode })
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/project-works/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  getBoqHeaders: async (projectWorkId) => {
    if (!projectWorkId) return []
    const qs = new URLSearchParams({ project_work_id: projectWorkId })
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/boq-headers/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  getBoqLineItems: async (boqHeaderId) => {
    if (!boqHeaderId) return []
    const qs = new URLSearchParams({ boq_header_id: boqHeaderId })
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/boq-header-line-items/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  getItemsByType: async (itemType, projectCode, boqHeaderLineItemId) => {
    if (!itemType || !boqHeaderLineItemId) return []
    const qs = new URLSearchParams({ item_type: itemType })
    if (projectCode) qs.set('project_code', projectCode)
    qs.set('boq_header_line_item', boqHeaderLineItemId)
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/items-by-type/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },
}

// ── Constants ──────────────────────────────────────────────────────────────────
const ITEM_TYPE_FALLBACK = [
  { value: 'RAW_MATERIAL', label: 'Raw Material' },
  { value: 'SERVICE', label: 'Service' },
  { value: 'OVERHEAD', label: 'Overhead' },
  { value: 'CONSUMABLE', label: 'Consumable' },
  { value: 'EQUIPMENT', label: 'Equipment' },
]

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'RECEIVED', label: 'Received' },
]

const EMPTY_PAGINATION = {
  currentPage: 1,
  totalPage: 1,
  previousPage: null,
  nextPage: null,
  totalData: 0,
}

const PAGE_SIZE = 10

// ── Component ──────────────────────────────────────────────────────────────────
const ItemRequisitionHistoryModal = ({
  show,
  onHide,
  item_id,
  project_code,
  item_type: itemTypeProp,
  project_work_id,
  boq_header_line_item_id,
  budgeting_line_item_id,
  status: statusProp,
  priority: priorityProp,
  date_from: dateFromProp,
  date_to: dateToProp,
  order_status,
  receive_status,
}) => {
  const makeInitialFilters = () => ({
    item_type: itemTypeProp || '',
    project_work: project_work_id || '',
    boq_header: '',
    boq_line_item: '',
    budget_item: '',
    status: statusProp || '',
    date_from: dateFromProp || '',
    date_to: dateToProp || '',
  })

  // ── Filter + table state ───────────────────────────────────────────────
  const [filters, setFilters] = useState(makeInitialFilters)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [fetchError, setFetchError] = useState('')

  // ── Dropdown options ───────────────────────────────────────────────────
  const [itemTypes, setItemTypes] = useState([])
  const [projectWorks, setProjectWorks] = useState([])
  const [boqHeaders, setBoqHeaders] = useState([])
  const [boqLineItems, setBoqLineItems] = useState([])
  const [budgetItems, setBudgetItems] = useState([])

  // ── Loading states ─────────────────────────────────────────────────────
  const [loadingBase, setLoadingBase] = useState(false)
  const [loadingBoqH, setLoadingBoqH] = useState(false)
  const [loadingBoqLI, setLoadingBoqLI] = useState(false)
  const [loadingBudget, setLoadingBudget] = useState(false)

  // ── Helpers ────────────────────────────────────────────────────────────
  const setFilter = (key, val) => {
    setFilters((f) => ({ ...f, [key]: val }))
    setPage(1)
  }

  // ── Init: load base lookups + reset state when modal opens ─────────────
  useEffect(() => {
    if (!show) return

    setBoqHeaders([])
    setBoqLineItems([])
    setBudgetItems([])
    setData([])
    setPagination(EMPTY_PAGINATION)
    setPage(1)
    setSearch('')
    setFetchError('')
    setFilters(makeInitialFilters())

    let cancelled = false
    setLoadingBase(true)
    Promise.all([historyApi.getItemTypes(), historyApi.getProjectWorks(project_code), historyApi.getBoqHeaders(project_work_id)])
      .then(([types, works, boqHeaders]) => {
        if (cancelled) return
        setItemTypes(types)
        setProjectWorks(works)
        setBoqHeaders(boqHeaders)
      })
      .catch(() => { })
      .finally(() => { if (!cancelled) setLoadingBase(false) })

    return () => { cancelled = true }
  }, [show]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cascade: BOQ headers when project work changes ─────────────────────
  useEffect(() => {
    setBoqHeaders([])
    setBoqLineItems([])
    setBudgetItems([])
    if (!filters.project_work) return
    let cancelled = false
    setLoadingBoqH(true)
    historyApi.getBoqHeaders(filters.project_work)
      .then((d) => { if (!cancelled) setBoqHeaders(d) })
      .catch(() => { })
      .finally(() => { if (!cancelled) setLoadingBoqH(false) })
    return () => { cancelled = true }
  }, [filters.project_work])

  // ── Cascade: BOQ line items when BOQ header changes ────────────────────
  useEffect(() => {
    setBoqLineItems([])
    setBudgetItems([])
    if (!filters.boq_header) return
    let cancelled = false
    setLoadingBoqLI(true)
    historyApi.getBoqLineItems(filters.boq_header)
      .then((d) => { if (!cancelled) setBoqLineItems(d) })
      .catch(() => { })
      .finally(() => { if (!cancelled) setLoadingBoqLI(false) })
    return () => { cancelled = true }
  }, [filters.boq_header])

  // ── Cascade: budget items when BOQ item + item type are set ───────────
  useEffect(() => {
    setBudgetItems([])
    if (!filters.boq_line_item || !filters.item_type) return
    let cancelled = false
    setLoadingBudget(true)
    historyApi.getItemsByType(filters.item_type, project_code, filters.boq_line_item)
      .then((d) => { if (!cancelled) setBudgetItems(d) })
      .catch(() => { })
      .finally(() => { if (!cancelled) setLoadingBudget(false) })
    return () => { cancelled = true }
  }, [filters.boq_line_item, filters.item_type]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fetch table data ────────────────────────────────────────────────────
  useEffect(() => {
    if (!show) return
    let cancelled = false
    setTableLoading(true)
    setFetchError('')

    const params = { page, page_size: PAGE_SIZE }

    // Fixed props passed through always (user filter overrides where applicable)
    if (item_id) params.item_id = item_id
    if (project_code) params.project_code = project_code
    if (priorityProp) params.priority = priorityProp
    if (order_status) params.order_status = order_status
    if (receive_status) params.receive_status = receive_status

    // Prop defaults (overridden by user's filter selection below)
    if (boq_header_line_item_id) params.boq_header_line_item_id = boq_header_line_item_id
    if (budgeting_line_item_id) params.budgeting_line_item_id = budgeting_line_item_id

    // User-controlled filters override the prop defaults
    if (filters.project_work) params.project_work_id = filters.project_work
    if (filters.boq_line_item) params.boq_header_line_item_id = filters.boq_line_item
    if (filters.budget_item) params.budgeting_line_item_id = filters.budget_item
    if (filters.status) params.status = filters.status
    if (filters.date_from) params.date_from = filters.date_from
    if (filters.date_to) params.date_to = filters.date_to

    historyApi
      .fetchByParams(params)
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
        // Error message may be a JSON-encoded array string, e.g. '["Item not found."]'
        let msg = err?.message || 'Failed to load requisitions.'
        try {
          const parsed = JSON.parse(msg)
          if (Array.isArray(parsed)) msg = parsed.join(' ')
        } catch { /* not JSON — use as-is */ }
        setFetchError(msg)
      })
      .finally(() => { if (!cancelled) setTableLoading(false) })

    return () => { cancelled = true }
  }, [show, filters, page, item_id, project_code, boq_header_line_item_id, budgeting_line_item_id, priorityProp, order_status, receive_status]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cascade change handlers ────────────────────────────────────────────
  const handleProjectWorkChange = (val) => {
    setFilters((f) => ({ ...f, project_work: val, boq_header: '', boq_line_item: '', budget_item: '' }))
    setBoqLineItems([])
    setBudgetItems([])
    setPage(1)
  }

  const handleBoqHeaderChange = (val) => {
    setFilters((f) => ({ ...f, boq_header: val, boq_line_item: '', budget_item: '' }))
    setBudgetItems([])
    setPage(1)
  }

  const handleBoqLineItemChange = (val) => {
    setFilters((f) => ({ ...f, boq_line_item: val, budget_item: '' }))
    setPage(1)
  }

  const handleClearFilters = () => {
    setFilters(makeInitialFilters())
    setBoqLineItems([])
    setBudgetItems([])
    setSearch('')
    setPage(1)
  }

  // ── Dropdown option lists ──────────────────────────────────────────────
  const resolvedItemTypes = itemTypes.length > 0 ? itemTypes : ITEM_TYPE_FALLBACK

  const projectWorkOptions = useMemo(
    () => projectWorks.map((pw) => ({ ...pw, display_label: pw.project_work_name })),
    [projectWorks],
  )

  const boqHeaderOptions = useMemo(
    () =>
      boqHeaders.map((h) => ({
        ...h,
        display_label: `${h.title || h.code}${h.version ? ` (v${h.version})` : ''}`,
      })),
    [boqHeaders],
  )

  const boqLineItemOptions = useMemo(
    () =>
      boqLineItems.map((li) => ({
        ...li,
        display_label: `${li.item_name ?? 'Item'} (id: ${li.id})`,
      })),
    [boqLineItems],
  )

  const budgetItemOptions = useMemo(
    () =>
      budgetItems.map((i) => ({
        ...i,
        display_label: `${i.name}${i.sku ? ` (${i.sku})` : ''}`,
      })),
    [budgetItems],
  )

  const hasActiveFilters = !!(
    search ||
    filters.item_type ||
    filters.boq_header ||
    filters.boq_line_item ||
    filters.budget_item ||
    filters.status ||
    filters.date_from ||
    filters.date_to
  )

  const filteredData = useMemo(() => {
    if (!search.trim()) return data
    const q = search.trim().toLowerCase()
    return data.filter(
      (r) =>
        (r.requisition_no && r.requisition_no.toLowerCase().includes(q)) ||
        (r.project_name && r.project_name.toLowerCase().includes(q)) ||
        (r.project_short_name && r.project_short_name.toLowerCase().includes(q)),
    )
  }, [data, search])

  // ── Table Configuration Hook ───────────────────────────────────────────
  const handleViewDetails = (record) => {
    window.open(`/requisition-management/requisition-details/${record.id}`, '_blank')
  }

  const { columns, actions } = useItemRequisitionHistoryTableConfig({
    onViewDetails: handleViewDetails,
  })

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title>Item Requisition History</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* ── Filters ──────────────────────────────────────────────────── */}
        <div className="border rounded p-3 mb-3 bg-light-subtle">
          <div className="row g-2">
            {/* Item Type */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Item Type</Form.Label>
                <Form.Select
                  className='py-2'
                  value={filters.item_type}
                  onChange={(e) => setFilter('item_type', e.target.value)}
                  disabled={loadingBase}>
                  <option value="">All Types</option>
                  {resolvedItemTypes.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* Project Work */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Project Work</Form.Label>
                <UniversalSearchableDropdown
                  options={projectWorkOptions}
                  value={filters.project_work}
                  onChange={(e) => handleProjectWorkChange(e.target.value)}
                  valueKey="project_work_id"
                  labelKey="project_work_name"
                  placeholder={loadingBase ? 'Loading…' : 'All project works'}
                  disabled={loadingBase}
                  showIcon={false}
                />
              </Form.Group>
            </div>

            {/* BOQ Header */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">BOQ Header</Form.Label>
                <UniversalSearchableDropdown
                  options={boqHeaderOptions}
                  value={filters.boq_header}
                  onChange={(e) => handleBoqHeaderChange(e.target.value)}
                  valueKey="id"
                  labelKey="display_label"
                  placeholder={loadingBoqH ? 'Loading…' : 'Select BOQ header…'}
                  disabled={!filters.project_work || loadingBoqH}
                  showIcon={false}
                />
              </Form.Group>
            </div>

            {/* BOQ Item */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">BOQ Item</Form.Label>
                <UniversalSearchableDropdown
                  options={boqLineItemOptions}
                  value={filters.boq_line_item}
                  onChange={(e) => handleBoqLineItemChange(e.target.value)}
                  valueKey="id"
                  labelKey="display_label"
                  placeholder={loadingBoqLI ? 'Loading…' : 'Select BOQ item…'}
                  disabled={!filters.boq_header || loadingBoqLI}
                  showIcon={false}
                />
              </Form.Group>
            </div>

            {/* Budget Item */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Budget Item</Form.Label>
                <UniversalSearchableDropdown
                  options={budgetItemOptions}
                  value={filters.budget_item}
                  onChange={(e) => setFilter('budget_item', e.target.value)}
                  valueKey="boq_budgeting_line_id"
                  labelKey="display_label"
                  placeholder={loadingBudget ? 'Loading…' : 'Select budget item…'}
                  disabled={!filters.boq_line_item || !filters.item_type || loadingBudget}
                  showIcon={false}
                />
              </Form.Group>
            </div>

            {/* Status */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Status</Form.Label>
                <Form.Select
                  className='py-2'
                  value={filters.status}
                  onChange={(e) => setFilter('status', e.target.value)}>
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </div>

            {/* Date From */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Date From</Form.Label>
                <Form.Control
                  type="date"
                  className='py-2'
                  value={filters.date_from}
                  onChange={(e) => setFilter('date_from', e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Date To */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Date To</Form.Label>
                <Form.Control
                  type="date"
                  className='py-2'
                  value={filters.date_to}
                  onChange={(e) => setFilter('date_to', e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Search */}
            <div className="col-lg-6 col-xl-4">
              <Form.Group>
                <Form.Label className="fw-medium small mb-1">Search</Form.Label>
                <Form.Control
                  type="search"
                  className="py-2"
                  placeholder="Search by requisition no. or project…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </Form.Group>
            </div>

            {/* Clear filters */}
            <div className="col-lg-6 col-xl-4 d-flex align-items-end justify-content-end">
              <AppButton
                variant="outline-secondary"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
                className="w-100 py-2">
                Clear Filters
              </AppButton>
            </div>
          </div>
        </div>

        {/* ── Fetch error ──────────────────────────────────────────────── */}
        {fetchError && (
          <Alert variant="danger" dismissible onClose={() => setFetchError('')} className="mb-3 py-2">
            {fetchError}
          </Alert>
        )}

        {/* ── Table ────────────────────────────────────────────────────── */}
        <div className="small text-muted mb-2">
          {pagination.totalData} record{pagination.totalData !== 1 ? 's' : ''} found
        </div>

        <div className="item-req-history-table">
          <TableView
            data={filteredData}
            columns={columns}
            actions={actions}
            loading={tableLoading}
            bordered
            emptyText="No requisitions found for this item."
            srStartsFrom={(pagination.currentPage - 1) * PAGE_SIZE}
            onRowClick={handleViewDetails}
          />
          <style>{`
            .item-req-history-table td,
            .item-req-history-table th {
              white-space: normal !important;
              word-break: break-word;
            }
            .item-req-history-table td:nth-child(1),
            .item-req-history-table td:nth-child(2),
            .item-req-history-table td:nth-child(6),
            .item-req-history-table td:nth-child(7),
            .item-req-history-table td:nth-child(8),
            .item-req-history-table td:nth-child(9),
            .item-req-history-table td:nth-child(10),
            .item-req-history-table td:nth-child(11),
            .item-req-history-table th:nth-child(1),
            .item-req-history-table th:nth-child(2),
            .item-req-history-table th:nth-child(6),
            .item-req-history-table th:nth-child(7),
            .item-req-history-table th:nth-child(8),
            .item-req-history-table th:nth-child(9),
            .item-req-history-table th:nth-child(10),
            .item-req-history-table th:nth-child(11) {
              white-space: nowrap !important;
            }
          `}</style>
        </div>

        <div className="mt-2">
          <PaginationBar
            info={pagination}
            onPage={setPage}
            pageSize={PAGE_SIZE}
          />
        </div>
      </Modal.Body>

      <Modal.Footer>
        <AppButton variant="light" onClick={onHide}>
          Close
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ItemRequisitionHistoryModal

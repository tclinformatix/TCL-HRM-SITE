'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'

import RequisitionFilters from './components/RequisitionFilters'
import RequisitionTableSection from '../components/RequisitionTableSection'
import CreateRequisitionModal from './components/CreateRequisitionModal'
import ApprovedRequisitionStats from '../approved-requisitions/components/ApprovedRequisitionStats'
import { requisitionApi } from './utils/requisitionApi'
import { usePageSetup } from './utils/usePageSetup'
import { STATUS_COLORS, PRIORITY_COLORS, EMPTY_PAGINATION, fmtDate, fmt } from './utils/helper'

// ── Debounce helper ──────────────────────────────────────────────
const useDebounce = (value, delay = 450) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ── Auto page size based on viewport height ────────────────────────
// Must only return values present in PaginationBar's PAGE_SIZE_OPTIONS [5, 10, 20, 50, 100]
const calcAutoPageSize = () => {
  if (typeof window === 'undefined') return 20
  const h = window.innerHeight
  if (h < 600) return 5
  if (h < 900) return 10
  return 20
}

// ── Column definitions ─────────────────────────────────────────────
const COLUMNS = [
  {
    key: 'requisition_no',
    label: 'Requisition No.',
    render: (v) => (
      <span className="fw-semibold requisition-no-link d-inline-block w-100">{v || '—'}</span>
    ),
  },
  {
    key: 'project_name',
    label: 'Project Name',
    render: (v, r) => (
      <span>
        <span className="fw-medium">{v || '—'}</span>
        {r.project_short_name && (
          <span className="d-block text-muted small">{r.project_short_name}</span>
        )}
      </span>
    ),
  },
  {
    key: 'description',
    label: 'Description',
    render: (v) => (
      <small className="text-muted text-truncate d-inline-block" style={{ maxWidth: 220 }}>
        {v || '—'}
      </small>
    ),
  },
  {
    key: 'created_at',
    label: 'Created On',
    render: (v) => <small className="text-muted">{fmtDate(v)}</small>,
  },
  {
    key: 'required_by_date',
    label: 'Required By',
    render: (v) => <small className="text-muted">{fmtDate(v)}</small>,
  },
  {
    key: 'created_by_name',
    label: 'Creator',
    render: (v) => <small className="text-muted">{v || '—'}</small>,
  },
  {
    key: 'line_item_count',
    label: 'Items',
    align: 'center',
    render: (v) => (
      <Badge bg="light" text="dark" className="border">
        {v ?? 0}
      </Badge>
    ),
  },
  {
    key: 'total_amount',
    label: 'Total Amount',
    align: 'end',
    render: (v) => fmt(v),
  },
  {
    key: 'priority',
    label: 'Priority',
    render: (v) => (
      <Badge bg={PRIORITY_COLORS[v] ?? 'secondary'} className="text-uppercase">
        {v || '—'}
      </Badge>
    ),
  },
  {
    key: 'requisition_status',
    label: 'Status',
    render: (v) => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v || '—'}</Badge>,
  },
]

// ── Page Component ─────────────────────────────────────────────────
const RequisitionListPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { uiPermissions, permissionsLoading, alert, showAlert, dismissAlert } = usePageSetup()

  const deleteModal  = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const submitModal  = useModal()
  const createModal  = useModal()

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [priorityFilterOptions, setPriorityFilterOptions] = useState([])
  const [requisitions, setRequisitions] = useState([])
  const [statistics, setStatistics] = useState(null)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [projectOptions, setProjectOptions] = useState([])
  const [creatorOptions, setCreatorOptions] = useState([])
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [autoPageSize, setAutoPageSize] = useState(20) // SSR-safe; updated on client mount

  const debouncedSearch = useDebounce(searchText)

  const urlFilters = useMemo(() => ({
    project:    searchParams.get('project')    || '',
    status:     searchParams.get('status')     || '',
    priority:   searchParams.get('priority')   || '',
    created_by: searchParams.get('created_by') || '',
    date_from:  searchParams.get('date_from')  || '',
    date_to:    searchParams.get('date_to')    || '',
    company:    searchParams.get('company')    || '',
  }), [searchParams])

  const page     = useMemo(() => Number(searchParams.get('page')      || 1),  [searchParams])
  const pageSize = useMemo(
    () => Number(searchParams.get('page_size') || autoPageSize),
    [searchParams, autoPageSize],
  )

  // Sync debounced search input -> URL param
  useEffect(() => {
    const current = searchParams.get('search') || ''
    if (debouncedSearch !== current) {
      patchUrl({ search: debouncedSearch, page: '1' })
    }
  }, [debouncedSearch]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto page size: set on mount and update on resize (only when user hasn't pinned page_size in URL)
  useEffect(() => {
    setAutoPageSize(calcAutoPageSize())
    let timer
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (!window.location.search.includes('page_size=')) {
          setAutoPageSize(calcAutoPageSize())
        }
      }, 300)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch whenever URL filters change (after init)
  useEffect(() => {
    if (initLoading) return
    const t = setTimeout(() => {
      fetchRequisitions({
        ...urlFilters,
        search: searchParams.get('search') || '',
        page,
        page_size: pageSize,
      })
    }, 200)
    return () => clearTimeout(t)
  }, [urlFilters, page, pageSize, searchParams, initLoading]) // eslint-disable-line react-hooks/exhaustive-deps

  // Initial load
  useEffect(() => {
    ;(async () => {
      try {
        const utilsData = await requisitionApi.getManagementUtils()
        const companyList = utilsData.companies || []
        setCompanies(companyList)

        // Parse status options
        const statusOpts = Object.entries(utilsData.requisition_status || {}).map(([value, label]) => ({ value, label }))
        setStatusFilterOptions(statusOpts)

        // Parse priority options
        const priorityOpts = Object.entries(utilsData.requisition_priority || {}).map(([value, label]) => ({ value, label }))
        setPriorityFilterOptions(priorityOpts)

        let targetCompanyId = searchParams.get('company') || searchParams.get('company_id')
        if (companyList.length > 0) {
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = String(companyList[0].id)
          }
          setCompany(targetCompanyId)
          if (!searchParams.get('company')) {
            patchUrl({ company: targetCompanyId })
          }
        }

        await fetchRequisitions({
          ...urlFilters,
          company: targetCompanyId || undefined,
          search: searchParams.get('search') || '',
          page,
          page_size: pageSize,
        })
        await loadFilterOptions(targetCompanyId)
      } catch (err) {
        // handled silently
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadFilterOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const data = await requisitionApi.getManagementUtils(companyId)
      const projects = data.projects || []
      setProjectOptions(
        projects.map((p) => ({
          value: p.project_code,
          label: p.project_name || p.project_code,
        }))
      )

      const employees = data.employees || []
      setCreatorOptions(
        employees.map((e) => ({
          value: String(e.employee_id),
          label: e.employee_full_name,
        }))
      )
    } catch {
      // silent – filter dropdowns are optional
    }
  }, [])

  const fetchRequisitions = useCallback(async (params = {}) => {
    setTableLoading(true)
    try {
      const data = await requisitionApi.getAll(params)
      const pg = data.pagination || {}
      setRequisitions(data.results || [])
      setStatistics(data.statistics || null)
      setPagination({
        currentPage:  pg.current_page  ?? 1,
        totalPage:    pg.total_pages   ?? 1,
        previousPage: pg.previous_page ?? null,
        nextPage:     pg.next_page     ?? null,
        totalData:    pg.total_count   ?? 0,
      })
    } catch (err) {
      showAlert(err.message || 'Failed to fetch requisitions.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [showAlert])

  const handleCompanyChange = useCallback(async (id) => {
    setCompany(id)
    setRequisitions([])
    setPagination(EMPTY_PAGINATION)
    setSearchText('')
    await loadFilterOptions(id)
    patchUrl({ company: id, page: '1' }, ['project', 'status', 'priority', 'created_by', 'date_from', 'date_to', 'search'])
  }, [patchUrl, loadFilterOptions])

  const handleFilterChange = useCallback((key, value) => {
    patchUrl({ [key]: value, page: '1' })
  }, [patchUrl])

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({ company }, ['project', 'status', 'priority', 'created_by', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl, company])

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedRecord?.id) return
    setSubmitting(true)
    setModalError('')
    try {
      const result = await requisitionApi.delete(selectedRecord.id)
      deleteModal.hide()
      setSelectedRecord(null)
      showAlert(result?.message || 'Requisition deleted successfully.', 'success')
      fetchRequisitions({ ...urlFilters, search: searchParams.get('search') || '', page, page_size: pageSize })
    } catch (err) {
      setModalError(err.message || 'Failed to delete requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [selectedRecord, urlFilters, page, pageSize, searchParams, fetchRequisitions, showAlert, deleteModal])

  const handleSubmitConfirm = useCallback(async () => {
    if (!selectedRecord?.id) return
    setSubmitting(true)
    setModalError('')
    try {
      await requisitionApi.submit(selectedRecord.id)
      submitModal.hide()
      setSelectedRecord(null)
      showAlert('Requisition submitted successfully.', 'success')
      fetchRequisitions({ ...urlFilters, search: searchParams.get('search') || '', page, page_size: pageSize })
    } catch (err) {
      setModalError(err.message || 'Failed to submit requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [selectedRecord, urlFilters, page, pageSize, searchParams, fetchRequisitions, showAlert, submitModal])

  const tableActions = useMemo(
    () =>
      [
        {
          key: 'submit',
          label: 'Submit',
          icon: 'solar:check-circle-broken',
          variant: 'soft-success',
          visible: uiPermissions.canSubmit,
          visibleWhen: (r) => r.requisition_status === 'DRAFT',
          onClick: (r) => { setSelectedRecord(r); submitModal.show() },
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-minimalistic-broken',
          variant: 'soft-danger',
          visible: uiPermissions.canDelete,
          visibleWhen: (r) => r.requisition_status === 'DRAFT',
          onClick: (r) => { setSelectedRecord(r); setModalError(''); deleteModal.show() },
        },
        {
          key: 'history',
          label: 'Audit History',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          visible: uiPermissions.canAuditView,
          onClick: (r) => { setSelectedRecord(r); recordHistory.show() },
        },
      ].filter((a) => a.visible !== false),
    [uiPermissions, deleteModal, submitModal, recordHistory],
  )

  const handlePageSizeChange = useCallback(
    (size) => patchUrl({ page_size: String(size), page: '1' }),
    [patchUrl],
  )

  const handleRowClick = useCallback(
    (row) => router.push(`/requisition-management/requisition-details/${row.id}`),
    [router],
  )

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Requisition Management"
        title="Requisition List"
        message={permissionsLoading ? 'Checking permissions…' : 'Loading…'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="requisition-list" requiredAction="view">
      <>
        <PageTitle subName="Requisition Management" title="Requisition List" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={dismissAlert}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        <Row>
          <Col xl={12}>
            <RequisitionFilters
              filters={urlFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              projectOptions={projectOptions}
              creatorOptions={creatorOptions}
              canAuditViewModel={uiPermissions.canAuditViewModel}
              onOpenHistory={historyModal.show}
              companyOptions={companies.map((c) => ({ value: String(c.id), label: c.company_name }))}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              priorityOptions={priorityFilterOptions}
              canCreate={uiPermissions.canCreate}
              onCreateRequisition={createModal.show}
            />

            {/* ── Requisition Analytics Summary ─────────────────── */}
            <ApprovedRequisitionStats
              stats={statistics}
              isApprovedOnly={false}
              onProjectClick={(projectCode) => handleFilterChange('project', projectCode)}
              onStatusClick={(statusCode) => handleFilterChange('status', statusCode)}
              onPriorityClick={(priorityCode) => handleFilterChange('priority', priorityCode)}
            />

            <Alert variant="primary" className="mb-3">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
              <small>
                Click on a row to view full requisition details and line items. Use the filters to
                narrow by project, status, priority, creator, or date range. Search by requisition
                number or description.
              </small>
            </Alert>

            <RequisitionTableSection
              title="All Requisitions"
              data={requisitions}
              columns={COLUMNS}
              actions={tableActions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={handleRowClick}
              emptyAction={
                uiPermissions.canCreate
                  ? {
                      label: 'Create Requisition',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: createModal.show,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <style jsx global>{`
          .requisition-list-table tbody tr:hover .requisition-no-link {
            text-decoration: underline;
            cursor: pointer;
          }
          .req-search-input {
            width: 300px;
            max-width: 100%;
          }
          @media (max-width: 576px) {
            .req-search-input {
              width: 100%;
              min-width: 180px;
            }
          }
        `}</style>

        <CreateRequisitionModal
          show={createModal.open}
          onHide={createModal.hide}
          onCreated={(id) => {
            createModal.hide()
            router.push(`/requisition-management/requisition-details/${id}`)
          }}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          title="Delete Requisition"
          message="Are you sure you want to delete this requisition? This action cannot be undone."
          itemName={selectedRecord?.requisition_no || '—'}
          submitting={submitting}
          error={modalError}
          onHide={() => { deleteModal.hide(); setSelectedRecord(null); setModalError('') }}
          onConfirm={handleDeleteConfirm}
        />

        {submitModal.open && (
          <ActionConfirmModal
            show={submitModal.open}
            onHide={() => { submitModal.hide(); setSelectedRecord(null); setModalError('') }}
            onConfirm={handleSubmitConfirm}
            itemName={selectedRecord?.requisition_no || '—'}
            message={`Submit requisition "${selectedRecord?.requisition_no || '—'}" for approval?`}
            variant="success"
            error={modalError}
            submitting={submitting}
          />
        )}

        <HistoryViewModal
          show={historyModal.open}
          modelName="Requisition List History"
          fetchData={() => requisitionApi.getHistory()}
          onHide={historyModal.hide}
        />

        <RecordHistoryModal
          show={recordHistory.open}
          modelName="Requisition"
          fetchData={() => requisitionApi.getHistory(selectedRecord?.id)}
          onHide={() => { recordHistory.hide(); setSelectedRecord(null) }}
        />
      </>
    </PageAccessGuard>
  )
}

export default RequisitionListPage

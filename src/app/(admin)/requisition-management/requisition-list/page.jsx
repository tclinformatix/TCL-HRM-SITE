'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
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
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'

import RequisitionFilters from './components/RequisitionFilters'
import RequisitionTableSection from '../components/RequisitionTableSection'
import CreateRequisitionModal from './modals/CreateRequisitionModal'
import ApprovedRequisitionStats from '../approved-requisitions/components/ApprovedRequisitionStats'
import { requisitionApi } from './utils/requisitionApi'
import { useRequisitionTableConfig } from './hooks/useRequisitionTableConfig'
import { EMPTY_PAGINATION } from './utils/helper'
import RaiseForPoModal from '../approved-requisitions/modals/RaiseForPoModal'
import { raisedRequisitionApi } from '../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi'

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

// ── Page Component ─────────────────────────────────────────────────
const RequisitionListPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const {
    loading: permissionsLoading,
    hasPermission,
    isSuperUser,
  } = usePagePermissions('requisition-list', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'submit'])

  const { loading: raisePermLoading, hasPermission: hasRaisePermission } = usePagePermissions('raised-requisitions-for-purchase', ['create'])

  const uiPermissions = useMemo(
    () => ({
      canView: hasPermission('view'),
      canCreate: hasPermission('create'),
      canUpdate: hasPermission('update'),
      canDelete: hasPermission('delete'),
      canAuditView: hasPermission('audit-view'),
      canAuditViewModel: hasPermission('audit-view-model'),
      canApprove: hasPermission('approve'),
      canReject: hasPermission('reject'),
      canSubmit: hasPermission('submit'),
      canRaisePo: hasRaisePermission('create'),
      isSuperUser,
    }),
    [hasPermission, hasRaisePermission, isSuperUser],
  )

  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const submitModal = useModal()
  const createModal = useModal()
  const raiseForPoModal = useModal()
  const [raisingForPo, setRaisingForPo] = useState(false)
  const [raiseForPoError, setRaiseForPoError] = useTimedState('')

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

  const urlFilters = useMemo(
    () => ({
      project: searchParams.get('project') || '',
      status: searchParams.get('status') || '',
      priority: searchParams.get('priority') || '',
      created_by: searchParams.get('created_by') || '',
      date_from: searchParams.get('date_from') || '',
      date_to: searchParams.get('date_to') || '',
      company: searchParams.get('company') || '',
    }),
    [searchParams],
  )

  const page = useMemo(() => Number(searchParams.get('page') || 1), [searchParams])
  const pageSize = useMemo(() => Number(searchParams.get('page_size') || autoPageSize), [searchParams, autoPageSize])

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
        if (err?.message) {
          showToast(err.message || 'Failed to load requisition utilities.', 'danger')
        }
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
        })),
      )

      const employees = data.employees || []
      setCreatorOptions(
        employees.map((e) => ({
          value: String(e.employee_id),
          label: e.employee_full_name,
        })),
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
        currentPage: pg.current_page ?? 1,
        totalPage: pg.total_pages ?? 1,
        previousPage: pg.previous_page ?? null,
        nextPage: pg.next_page ?? null,
        totalData: pg.total_count ?? 0,
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch requisitions.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setRequisitions([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadFilterOptions(id)
      patchUrl({ company: id, page: '1' }, ['project', 'status', 'priority', 'created_by', 'date_from', 'date_to', 'search'])
    },
    [patchUrl, loadFilterOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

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
      showToast(result?.message || 'Requisition deleted successfully.', 'success')
      fetchRequisitions({ ...urlFilters, search: searchParams.get('search') || '', page, page_size: pageSize })
    } catch (err) {
      setModalError(err.message || 'Failed to delete requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [selectedRecord, urlFilters, page, pageSize, searchParams, fetchRequisitions, deleteModal])

  const handleSubmitConfirm = useCallback(async () => {
    if (!selectedRecord?.id) return
    setSubmitting(true)
    setModalError('')
    try {
      await requisitionApi.submit(selectedRecord.id)
      submitModal.hide()
      setSelectedRecord(null)
      showToast('Requisition submitted successfully.', 'success')
      fetchRequisitions({ ...urlFilters, search: searchParams.get('search') || '', page, page_size: pageSize })
    } catch (err) {
      setModalError(err.message || 'Failed to submit requisition.')
    } finally {
      setSubmitting(false)
    }
  }, [selectedRecord, urlFilters, page, pageSize, searchParams, fetchRequisitions, submitModal])

  const handleSubmitClick = useCallback(
    (row) => {
      setSelectedRecord(row)
      submitModal.show()
    },
    [submitModal],
  )

  const handleDeleteClick = useCallback(
    (row) => {
      setSelectedRecord(row)
      setModalError('')
      deleteModal.show()
    },
    [deleteModal, setModalError],
  )

  const handleHistoryClick = useCallback(
    (row) => {
      setSelectedRecord(row)
      recordHistory.show()
    },
    [recordHistory],
  )

  const handleRaiseForPoClick = useCallback(
    (row) => {
      setSelectedRecord(row)
      setRaiseForPoError('')
      raiseForPoModal.show()
    },
    [raiseForPoModal, setRaiseForPoError]
  )

  const handleRaiseForPoSubmit = useCallback(
    async (payload) => {
      setRaisingForPo(true)
      setRaiseForPoError('')
      try {
        const result = await raisedRequisitionApi.create(payload)
        raiseForPoModal.hide()
        setSelectedRecord(null)
        showToast('Successfully raised requisition for Purchase Order.', 'success')
        if (result?.id) {
          router.push(`/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${company}&from=requisition-list`)
        } else {
          fetchRequisitions({
            ...urlFilters,
            search: searchParams.get('search') || '',
            page,
            page_size: pageSize,
          })
        }
      } catch (err) {
        setRaiseForPoError(err.message || 'Failed to raise requisition for Purchase Order.')
      } finally {
        setRaisingForPo(false)
      }
    },
    [page, pageSize, urlFilters, fetchRequisitions, raiseForPoModal, router, company, searchParams],
  )

  const can = useMemo(
    () => ({
      submit: uiPermissions.canSubmit,
      delete: uiPermissions.canDelete,
      auditView: uiPermissions.canAuditView,
      raiseForPo: uiPermissions.canRaisePo,
    }),
    [uiPermissions],
  )

  const { columns, actions } = useRequisitionTableConfig({
    can,
    onSubmit: handleSubmitClick,
    onDelete: handleDeleteClick,
    onHistory: handleHistoryClick,
    onRaiseForPo: handleRaiseForPoClick,
  })

  const handlePageSizeChange = useCallback((size) => patchUrl({ page_size: String(size), page: '1' }), [patchUrl])

  const handleRowClick = useCallback((row) => router.push(`/requisition-management/requisition-details/${row.id}`), [router])

  if (permissionsLoading || raisePermLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Requisition Management"
        title="Requisition List"
        message={permissionsLoading || raisePermLoading ? 'Checking permissions…' : 'Loading…'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="requisition-list" requiredAction="view">
      <>
        <PageTitle subName="Requisition Management" title="Requisition List" />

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

            <div className="mb-3 border rounded p-2 bg-light">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted" />
              <small className="text-muted">
                Click on a row to view full requisition details and line items. Use the filters to narrow by project, status, priority, creator, or
                date range. Search by requisition number or description.
              </small>
            </div>

            <RequisitionTableSection
              title="All Requisitions"
              data={requisitions}
              columns={columns}
              actions={actions}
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
          onHide={() => {
            deleteModal.hide()
            setSelectedRecord(null)
            setModalError('')
          }}
          onConfirm={handleDeleteConfirm}
        />

        {submitModal.open && (
          <ActionConfirmModal
            show={submitModal.open}
            onHide={() => {
              submitModal.hide()
              setSelectedRecord(null)
              setModalError('')
            }}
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
          onHide={() => {
            recordHistory.hide()
            setSelectedRecord(null)
          }}
        />

        <RaiseForPoModal
          show={raiseForPoModal.open}
          onHide={() => {
            raiseForPoModal.hide()
            setSelectedRecord(null)
            setRaiseForPoError('')
          }}
          onSave={handleRaiseForPoSubmit}
          requisition={selectedRecord}
          submitting={raisingForPo}
          error={raiseForPoError}
        />
      </>
    </PageAccessGuard>
  )
}

export default RequisitionListPage

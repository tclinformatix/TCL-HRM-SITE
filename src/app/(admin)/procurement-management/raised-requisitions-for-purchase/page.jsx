'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'


import { raisedRequisitionApi } from './utils/raisedRequisitionApi'
import RaisedRequisitionFilters from './components/RaisedRequisitionFilters'
import RaisedRequisitionTableSection from './components/RaisedRequisitionTableSection'
import RaisedRequisitionEditModal from './modals/RaisedRequisitionEditModal'
import RaiseRequisitionModal from './modals/RaiseRequisitionModal'
import { useRaisedRequisitionTableConfig } from './hooks/useRaisedRequisitionTableConfig'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import RaisedRequisitionStats from './components/RaisedRequisitionStats'

const RaisedRequisitionsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions(
    'raised-requisitions-for-purchase',
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
  )

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission]
  )

  // Query Params

  const status = searchParams.get('status') || ''
  const requisition = searchParams.get('requisition') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // State
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [requisitions, setRequisitions] = useState([])
  const [statusOptions, setStatusOptions] = useState([])
  
  const [raisedRequisitions, setRaisedRequisitions] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [statistics, setStatistics] = useState(null)
  const [showStats, setShowStats] = useState(false)
  
  // Modals state
  const [showRaiseModal, setShowRaiseModal] = useState(false)
  const raiseError = ''
  const setRaiseError = (msg) => { if (msg) showToast(msg, 'danger') }

  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const modalError = ''
  const setModalError = (msg) => { if (msg) showToast(msg, 'danger') }
  const [submitting, setSubmitting] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const deleteError = ''
  const setDeleteError = (msg) => { if (msg) showToast(msg, 'danger') }
  const [deleting, setDeleting] = useState(false)

  const recordHistory = useModal()
  const historyModal = useModal()

  const companyName = useMemo(
    () => companies.find((item) => String(item.id) === String(company))?.company_name ?? '',
    [companies, company]
  )

  useEffect(() => {
    document.title = companyName
      ? `Raised Requisitions - ${companyName} - NEXORA`
      : 'Raised Requisitions - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch lists
  const fetchRaisedRequisitions = useCallback(
    async (compId, pageNum, size, filters = {}) => {
      if (!compId) return
      setTableLoading(true)
      try {
        const data = await raisedRequisitionApi.list(compId, size, pageNum, filters)
        setRaisedRequisitions(data.results || [])
        setStatistics(data.statistics || null)
        setPagination({
          currentPage: data.pagination?.current_page ?? 1,
          totalPage: data.pagination?.total_pages ?? 1,
          previousPage: data.pagination?.has_previous ? (data.pagination?.current_page - 1) : null,
          nextPage: data.pagination?.has_next ? (data.pagination?.current_page + 1) : null,
          totalRecords: data.pagination?.total_count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch raised requisitions.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    []
  )

  // Fetch options for selected company
  const loadCompanyUtils = useCallback(async (compId) => {
    if (!compId) {
      setRequisitions([])
      setStatusOptions([])
      return
    }

    try {
      const data = await raisedRequisitionApi.getUtils({ company_id: compId })

      // Map requisitions
      const reqList = Array.isArray(data?.requisitions) ? data.requisitions : []
      setRequisitions(reqList.map((r) => ({ value: String(r.id), label: r.requisition_no })))

      // Map status list
      const rawStatuses = data?.raised_for_po_status || {}
      setStatusOptions(
        Object.entries(rawStatuses).map(([key, val]) => ({
          value: key,
          label: String(val),
        }))
      )
    } catch (err) {
      setRequisitions([])
      setStatusOptions([])
      showToast(err.message || 'Failed to load options for company.', 'danger')
    }
  }, [])

  // Initial load
  useEffect(() => {
    ;(async () => {
      try {
        const data = await raisedRequisitionApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company_id') || searchParams.get('company')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadCompanyUtils(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company_id', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Company selection handler
  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setRaisedRequisitions([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadCompanyUtils(id)
      patchUrl({ company_id: id }, ['status', 'requisition', 'date_from', 'date_to', 'search', 'page'])
    },
    [loadCompanyUtils, patchUrl]
  )

  // Filter change handlers
  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl]
  )

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'requisition', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (requisition) filters.requisition = requisition
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, requisition, dateFrom, dateTo, searchTextFromUrl])

  const canResetFilter = useMemo(
    () => Boolean(status || requisition || dateFrom || dateTo || searchTextFromUrl),
    [status, requisition, dateFrom, dateTo, searchTextFromUrl]
  )

  // Fetch list on changes
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchRaisedRequisitions(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchRaisedRequisitions, initLoading])

  // Sync Search Query parameter
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handlePageSizeChange = useCallback(
    (size) => {
      patchUrl({ page_size: String(size), page: '1' })
    },
    [patchUrl]
  )

  // Raise Requisition handler (Create)
  const handleRaiseRequisition = useCallback(
    async (payload) => {
      setSubmitting(true)
      setRaiseError('')
      try {
        const response = await raisedRequisitionApi.create(payload)
        const newId = response?.id
        setShowRaiseModal(false)
        showToast('Requisition raised successfully.', 'success')
        if (newId) {
          router.push(`/procurement-management/raised-requisitions-for-purchase/${newId}?company_id=${company}`)
        } else {
          await fetchRaisedRequisitions(company, page, pageSize, activeFilters)
        }
      } catch (err) {
        setRaiseError(err.message || 'Failed to raise requisition.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, page, pageSize, activeFilters, fetchRaisedRequisitions, router]
  )

  // Save Remarks handler (Update)
  const handleSaveRemarks = useCallback(
    async (payload) => {
      if (!selectedRecord?.id) return
      setSubmitting(true)
      setModalError('')
      try {
        await raisedRequisitionApi.update(selectedRecord.id, payload)
        setShowEditModal(false)
        setSelectedRecord(null)
        showToast('Remarks updated successfully.', 'success')
        await fetchRaisedRequisitions(company, page, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to update remarks.')
      } finally {
        setSubmitting(false)
      }
    },
    [selectedRecord, company, page, pageSize, activeFilters, fetchRaisedRequisitions]
  )

  // Delete handler
  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedRecord?.id) return
    setDeleting(true)
    setDeleteError('')
    try {
      const result = await raisedRequisitionApi.delete(selectedRecord.id)
      setShowDeleteModal(false)
      setSelectedRecord(null)
      showToast(result?.message || 'Record deleted successfully.', 'success')
      await fetchRaisedRequisitions(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [selectedRecord, company, page, pageSize, activeFilters, fetchRaisedRequisitions])

  // Company options for filter dropdown
  const companyOptions = useMemo(
    () => companies.map((c) => ({ value: String(c.id), label: c.company_name })),
    [companies]
  )

  const handleViewDetails = useCallback(
    (row) => {
      router.push(
        `/procurement-management/raised-requisitions-for-purchase/${row.id}?company_id=${company}`
      )
    },
    [router, company]
  )

  // Table Configuration Hook
  const { columns, actions } = useRaisedRequisitionTableConfig({
    can,
    setSelectedRecord,
    setShowDeleteModal,
    recordHistory,
    onView: handleViewDetails,
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Raised Requisitions For Purchase"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Configuration...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="raised-requisitions-for-purchase" requiredAction="view">
      <>
        <PageTitle subName="Procurement" title="Raised Requisitions For Purchase" />

        <Row>
          <Col xl={12}>
            <RaisedRequisitionFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              requisitionOptions={requisitions}
              statusOptions={statusOptions}
              filters={{
                status,
                requisition,
                date_from: dateFrom,
                date_to: dateTo,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              onClearFilters={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              onCreateClick={() => setShowRaiseModal(true)}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={historyModal.show}
            />

            <RaisedRequisitionStats
              stats={statistics}
              show={showStats}
              onToggle={() => setShowStats(!showStats)}
              onStatusClick={(statusKey) => handleFilterChange('status', statusKey)}
            />

            <RaisedRequisitionTableSection
              data={raisedRequisitions}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => patchUrl({ page: String(page) })}
              company={company}
              onRowClick={(row) => {
                router.push(
                  `/procurement-management/raised-requisitions-for-purchase/${row.id}?company_id=${company}`
                )
              }}
              rowClassName={() => 'entity-list-row cursor-pointer'}
            />
          </Col>
        </Row>

        <RaiseRequisitionModal
          show={showRaiseModal}
          onHide={() => setShowRaiseModal(false)}
          onSave={handleRaiseRequisition}
          companyId={company}
          requisitionOptions={requisitions}
          submitting={submitting}
          error={raiseError}
        />

        <RaisedRequisitionEditModal
          show={showEditModal}
          onHide={() => {
            setShowEditModal(false)
            setSelectedRecord(null)
            setModalError('')
          }}
          onSave={handleSaveRemarks}
          record={selectedRecord}
          submitting={submitting}
          error={modalError}
        />

        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setSelectedRecord(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Raised Requisition"
          message="Are you sure you want to delete this raised requisition record?"
          itemName={selectedRecord?.requisition_no_display}
          submitting={deleting}
          error={deleteError}
        />

        <HistoryViewModal
          show={historyModal.open}
          fetchData={() => raisedRequisitionApi.getHistory()}
          onHide={historyModal.hide}
          modelName="Raised Requisition History"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => raisedRequisitionApi.getStatusHistory(selectedRecord?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedRecord(null)
          }}
          modelName="Raised Requisition"
        />
      </>
    </PageAccessGuard>
  )
}

export default RaisedRequisitionsPage

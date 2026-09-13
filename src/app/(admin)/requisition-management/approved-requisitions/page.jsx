'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import ApprovedRequisitionFilters from './components/ApprovedRequisitionFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import ApprovedRequisitionStats from './components/ApprovedRequisitionStats'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import { approvedRequisitionApi } from './utils/approvedRequisitionApi'
import { useRequisitionTableConfig } from '../hooks/useRequisitionTableConfig'
import RaiseForPoModal from './modals/RaiseForPoModal'
import { raisedRequisitionApi } from '../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi'

const FEATURE_NAME = 'approved-requisitions'

const getTodayDateString = () => {
  const today = new Date()
  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, '0')
  const dd = String(today.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} 23:59:59`
}

const ApprovedRequisitionsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // 1. Permissions
  // `approved-requisitions` is a menu key with only a `view` decorator behind it, so it has
  // only a View permission to grant. The audit history this page opens is served by the
  // requisition endpoints (`get_requisition_history` / `get_requisition_model_history`),
  // which are guarded by `requisition-list`, so the two audit actions have to be read from
  // there — asked of `approved-requisitions` they were always false.
  const { loading: permissionsLoading, can: approvedPermissions } = useModulePermissions(FEATURE_NAME, ['view'])
  const { loading: auditPermissionsLoading, can: requisitionPermissions } = useModulePermissions('requisition-list', [
    'audit-view', 'audit-view-model'
  ])
  const { loading: raisedPermissionsLoading, can: raisePermissions } = useModulePermissions('raised-requisitions-for-purchase', ['create'])

  // 2. Utils Loader
  const [company, setCompany] = useState('')
  const [showStats, setShowStats] = useState(false)

  const fetchApprovedUtils = useCallback(async (companyId) => {
    const response = await approvedRequisitionApi.getManagementUtils(companyId)
    return response
  }, [])

  const {
    initLoading,
    companies = [],
    requisition_priority: rawPriorities = {},
    projects = [],
  } = useModuleUtils(
    fetchApprovedUtils,
    {
      companies: [],
      requisition_priority: {},
      projects: { default: [], deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load approved requisition options',
    }
  )

  // Option mappers
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const priorityOptions = useOpt(rawPriorities)
  const projectOptions = useOpt(projects, 'project_code', (p) => p.project_name || p.project_code)

  // 3. Filters setup
  const filtersHook = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['approval_date_from', 'approval_date_to', 'project', 'priority', 'raised_for_po'],
    defaultPageSize: 10,
  })

  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleClearFilters,
    handleCompanyChange,
  } = filtersHook

  // Auto-populate approval_date_to if missing on mount
  useEffect(() => {
    if (!searchParams.get('approval_date_to')) {
      patchUrl({ approval_date_to: getTodayDateString() })
    }
  }, [searchParams, patchUrl])

  // Intercept/Validate Filter Changes
  const handleFilterChange = useCallback(
    (key, value) => {
      if (key === 'approval_date_from' || key === 'approval_date_to') {
        const now = new Date()

        if (value) {
          const selectedDate = new Date(value.replace(' ', 'T'))
          if (selectedDate > now) {
            showToast('Approval date cannot be in the future.', 'danger')
            return
          }
        }

        const dateToVal = activeFilters.approval_date_to || getTodayDateString()
        const dateFromVal = activeFilters.approval_date_from || ''

        if (key === 'approval_date_from' && value && dateToVal) {
          const fromDate = new Date(value.replace(' ', 'T'))
          const toDate = new Date(dateToVal.replace(' ', 'T'))
          if (fromDate > toDate) {
            showToast('From date cannot exceed To date.', 'danger')
            return
          }
        }
        if (key === 'approval_date_to' && value && dateFromVal) {
          const fromDate = new Date(dateFromVal.replace(' ', 'T'))
          const toDate = new Date(value.replace(' ', 'T'))
          if (fromDate > toDate) {
            showToast('From date cannot exceed To date.', 'danger')
            return
          }
        }
      }
      filtersHook.handleFilterChange(key, value)
    },
    [filtersHook, activeFilters]
  )

  // 4. Fetch Paginated List
  const fetchApprovedList = useCallback(async (companyId, size, pageNum, filters) => {
    const { search, ...restFilters } = filters || {}
    const queryFilters = {
      company: companyId,
      approval_date_to: getTodayDateString(),
      ...restFilters,
    }
    return approvedRequisitionApi.get(
      size,
      pageNum,
      search || undefined,
      queryFilters
    )
  }, [])

  const [statistics, setStatistics] = useState(null)

  const {
    dataList: requisitions,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchApprovedRequisitions,
  } = useFetchList(fetchApprovedList, {
    errorMessage: 'Failed to fetch approved requisitions.',
    mapData: (data) => {
      setStatistics(data?.statistics || null)
      return data?.results || []
    }
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchApprovedRequisitions(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchApprovedRequisitions, initLoading])

  // Modals & Record actions
  const raiseForPoModal = useModal()
  const [raisingForPo, setRaisingForPo] = useState(false)
  const [raiseForPoError, setRaiseForPoError] = useState('')
  const [selectedRecord, setSelectedRecord] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'Requisition',
    basePath: '/requisition-management/approved-requisitions',
    selectedCompany: company,
    historyApiFn: approvedRequisitionApi.getHistory,
    modelHistoryApiFn: approvedRequisitionApi.getHistory,
    recordLabel: (row) => row?.requisition_no || 'Requisition',
  })

  const handleRaiseForPoClick = useCallback(
    (row) => {
      setSelectedRecord(row)
      setRaiseForPoError('')
      raiseForPoModal.show()
    },
    [raiseForPoModal]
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
          router.push(`/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${company}&from=approved-requisitions`)
        } else {
          fetchApprovedRequisitions(company, pageNo, pageSize, activeFilters)
        }
      } catch (err) {
        setRaiseForPoError(err.message || 'Failed to raise requisition for Purchase Order.')
      } finally {
        setRaisingForPo(false)
      }
    },
    [pageNo, pageSize, activeFilters, fetchApprovedRequisitions, raiseForPoModal, router, company]
  )

  const can = useMemo(
    () => ({
      view: approvedPermissions.view,
      auditView: requisitionPermissions.auditView,
      auditViewModel: requisitionPermissions.auditViewModel,
      raiseForPo: raisePermissions.create,
    }),
    [approvedPermissions, requisitionPermissions, raisePermissions]
  )

  const { columns, actions } = useRequisitionTableConfig({
    onView: (row) => {
      router.push(`/requisition-management/requisition-details/${row.id}?from=approved`)
    },
    onSubmit: () => { },
    onDelete: () => { },
    onHistory: recordActions.recordHistoryModal.show,
    onRaiseForPo: handleRaiseForPoClick,
  })

  const handleRowClick = useCallback((row) => {
    router.push(`/requisition-management/requisition-details/${row.id}?from=approved`)
  }, [router])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || auditPermissionsLoading || raisedPermissionsLoading || initLoading}
        subName="Requisition Management"
        title="Approved Requisitions"
      >
        <PageTitle title="Approved Requisitions" />

        <Row>
          <Col xl={12}>
            <ApprovedRequisitionFilters
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              canAuditViewModel={requisitionPermissions.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              projectOptions={projectOptions}
              priorityOptions={priorityOptions}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats((prev) => !prev)}
                />
              }
            />

            {/* ── Statistics Summary ──────────────────────────── */}
            <ApprovedRequisitionStats
              stats={statistics}
              isApprovedOnly={true}
              isOpen={showStats}
              onClose={() => setShowStats(false)}
              onProjectClick={(projectCode) => handleFilterChange('project', projectCode)}
              onPriorityClick={(priorityCode) => handleFilterChange('priority', priorityCode)}
              onRaisedForPOClick={(val) => handleFilterChange('raised_for_po', val)}
            />

            <SmartTableSection
              title="Approved Requisitions"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={requisitions}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Requisition No, Description, Project No…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleRowClick}
              emptyText="No approved requisitions found."
              selectCompanyText="Select a company to view approved requisitions."
            />
          </Col>
        </Row>

        <RaiseForPoModal
          show={raiseForPoModal.open}
          onHide={() => {
            raiseForPoModal.hide()
            setSelectedRecord(null)
            setRaiseForPoError('')
          }}
          onSave={handleRaiseForPoSubmit}
          requisition={selectedRecord}
          companyId={company}
          submitting={raisingForPo}
          error={raiseForPoError}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ApprovedRequisitionsPage

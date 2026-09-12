'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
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

import RequisitionFilters from './components/RequisitionFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import CreateRequisitionModal from './modals/CreateRequisitionModal'
import ApprovedRequisitionStats from '../approved-requisitions/components/ApprovedRequisitionStats'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import { requisitionApi } from './utils/requisitionApi'
import { useRequisitionTableConfig } from '../hooks/useRequisitionTableConfig'
import RaiseForPoModal from '../approved-requisitions/modals/RaiseForPoModal'
import { raisedRequisitionApi } from '../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi'

const FEATURE_NAME = 'requisition-list'

const RequisitionListPage = () => {
  const router = useRouter()

  // 1. Permissions
  // Only the actions the ERP decorators declare for this feature. `approve` and `reject`
  // were asked for here and no requisition endpoint is guarded by either, so they could
  // never be granted to anybody and always read as false.
  const { loading: permissionsLoading, can: reqPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export'
  ])
  const { loading: raisePermLoading, can: raisePermissions } = useModulePermissions('raised-requisitions-for-purchase', ['create'])

  // 2. Utils Loader
  const [company, setCompany] = useState('')
  const [showStats, setShowStats] = useState(false)

  const fetchRequisitionUtils = useCallback(async (companyId) => {
    const response = await requisitionApi.getManagementUtils(companyId)
    return response
  }, [])

  const {
    initLoading,
    companies = [],
    requisition_status: rawStatuses = {},
    requisition_priority: rawPriorities = {},
    projects = [],
    employees = [],
  } = useModuleUtils(
    fetchRequisitionUtils,
    {
      companies: [],
      requisition_status: {},
      requisition_priority: {},
      projects: { default: [], deps: [company] },
      employees: { default: [], deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load requisition options',
    }
  )

  // Dropdown option mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(rawStatuses)
  const priorityOptions = useOpt(rawPriorities)
  const projectOptions = useOpt(projects, 'project_code', (p) => p.project_name || p.project_code)
  const creatorOptions = useOpt(employees, (e) => String(e.employee_id), (e) => `${e.employee_full_name} (${e.employee_id})`)

  // 3. Filters setup
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['project', 'status', 'priority', 'created_by', 'date_from', 'date_to'],
    defaultPageSize: 20,
  })

  // 4. Fetch Paginated List
  const fetchRequisitionsList = useCallback(async (companyId, size, pageNum, filters) => {
    return requisitionApi.getAll({
      company: companyId,
      page_size: size,
      page: pageNum,
      project: filters?.project || undefined,
      status: filters?.status || undefined,
      priority: filters?.priority || undefined,
      created_by: filters?.created_by || undefined,
      date_from: filters?.date_from || undefined,
      date_to: filters?.date_to || undefined,
      search: filters?.search || undefined,
    })
  }, [])

  const [statistics, setStatistics] = useState(null)

  const {
    dataList: requisitions,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchRequisitions,
  } = useFetchList(fetchRequisitionsList, {
    errorMessage: 'Failed to fetch requisitions.',
    mapData: (data) => {
      setStatistics(data?.statistics || null)
      return data?.results || []
    }
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchRequisitions(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRequisitions, initLoading])

  // Modals & Record actions
  const createModal = useModal()
  const raiseForPoModal = useModal()
  const [raisingForPo, setRaisingForPo] = useState(false)
  const [raiseForPoError, setRaiseForPoError] = useState('')
  const [selectedRecord, setSelectedRecord] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'Requisition',
    basePath: '/requisition-management/requisition-list',
    selectedCompany: company,
    deleteApiFn: requisitionApi.delete,
    historyApiFn: requisitionApi.getHistory,
    modelHistoryApiFn: requisitionApi.getHistory,
    recordLabel: (row) => row?.requisition_no || 'Requisition',
    onDeleteSuccess: () => {
      fetchRequisitions(company, pageNo, pageSize, activeFilters)
    },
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
          router.push(`/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${company}&from=requisition-list`)
        } else {
          fetchRequisitions(company, pageNo, pageSize, activeFilters)
        }
      } catch (err) {
        setRaiseForPoError(err.message || 'Failed to raise requisition for Purchase Order.')
      } finally {
        setRaisingForPo(false)
      }
    },
    [pageNo, pageSize, activeFilters, fetchRequisitions, raiseForPoModal, router, company]
  )

  const can = useMemo(
    () => ({
      view: reqPermissions.view,
      delete: reqPermissions.delete,
      auditView: reqPermissions.auditView,
      raiseForPo: raisePermissions.create,
    }),
    [reqPermissions, raisePermissions]
  )

  const { columns, actions } = useRequisitionTableConfig({
    onView: (row) => {
      router.push(`/requisition-management/requisition-details/${row.id}`)
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onRaiseForPo: handleRaiseForPoClick,
  })

  const handleRowClick = useCallback((row) => {
    router.push(`/requisition-management/requisition-details/${row.id}`)
  }, [router])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || raisePermLoading || initLoading}
        subName="Requisition Management"
        title="Requisition List"
      >
        <PageTitle title="Requisition List" />

        <Row>
          <Col xl={12}>
            <RequisitionFilters
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              projectOptions={projectOptions}
              creatorOptions={creatorOptions}
              canAuditViewModel={reqPermissions.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              priorityOptions={priorityOptions}
              canCreate={reqPermissions.create}
              onCreateRequisition={createModal.show}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats((prev) => !prev)}
                />
              }
            />

            {/* ── Requisition Analytics Summary ─────────────────── */}
            <ApprovedRequisitionStats
              stats={statistics}
              isApprovedOnly={false}
              isOpen={showStats}
              onClose={() => setShowStats(false)}
              onProjectClick={(projectCode) => handleFilterChange('project', projectCode)}
              onStatusClick={(statusCode) => handleFilterChange('status', statusCode)}
              onPriorityClick={(priorityCode) => handleFilterChange('priority', priorityCode)}
            />

            <div className="mb-3 border rounded p-2 bg-light d-flex align-items-center">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
              <small className="text-muted">
                Click on a row to view full requisition details and line items. Use the filters to narrow by project, status, priority, creator, or
                date range. Search by requisition number or description.
              </small>
            </div>

            <SmartTableSection
              title="All Requisitions"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={requisitions}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Requisition No, Description, Project Code…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleRowClick}
              emptyText="No requisitions found."
              selectCompanyText="Select a company to view requisitions."
            />
          </Col>
        </Row>

        <CreateRequisitionModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={company}
          onCreated={(id) => {
            createModal.hide()
            router.push(`/requisition-management/requisition-details/${id}`)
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
          companyId={company}
          submitting={raisingForPo}
          error={raiseForPoError}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RequisitionListPage

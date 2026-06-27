'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'
import { toPositiveInt } from '@/utils/query'
import { showToast } from '@/utils/toast'

import { materialIssueApi } from './utils/materialIssueApi'
import MaterialIssueFilters from './components/MaterialIssueFilters'
import MaterialIssueTable from './components/MaterialIssueTable'
import { CreateFreeFormModal, CreateFromRequisitionModal } from './components/MaterialIssueCreateModal'

const MaterialIssuePage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'material-issue': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(() => ({
    view: hasPermission('material-issue', 'view'),
    create: hasPermission('material-issue', 'create'),
    update: hasPermission('material-issue', 'update'),
    delete: hasPermission('material-issue', 'delete'),
    auditView: hasPermission('material-issue', 'audit-view'),
    auditViewModel: hasPermission('material-issue', 'audit-view-model'),
  }), [hasPermission])

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const {
    initLoading,
    selectedCompany,
    setSelectedCompany,
    companies,
    statuses,
    projects,
    warehouses,
    requisitions,
    costCenters,
  } = useModuleUtils(materialIssueApi.getUtils, {
    companies: [],
    statuses: { default: {}, key: 'material_issue_status' },
    projects: { default: [], deps: [selectedCompany] },
    warehouses: { default: [], deps: [selectedCompany, project, requisition] },
    requisitions: { default: [], deps: [selectedCompany, project, requisition], keepIf: requisition },
    costCenters: { default: [], deps: [selectedCompany, project, requisition], key: 'cost_centers' },
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    fetchList,
  } = useFetchList(materialIssueApi.list, {
    errorMessage: 'Failed to fetch material issue records.',
  })

  // Filters and URL state using global hook
  const {
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany,
    setSelectedCompany,
    filterKeys: ['status', 'warehouse', 'project', 'requisition', 'date_from', 'date_to', 'is_reversed'],
  })

  const project = activeFilters.project || ''
  const requisition = activeFilters.requisition || ''

  // Creation modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showCreateFromReqModal, setShowCreateFromReqModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Material Issue',
    deleteApiFn: materialIssueApi.deleteIssue,
    historyApiFn: materialIssueApi.getHistory,
    modelHistoryApiFn: materialIssueApi.getModelHistory,
    onDeleteSuccess: () => fetchList(selectedCompany, pageNo, pageSize, activeFilters),
  })






  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])



  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/material-issue/${row.id}?company=${selectedCompany}`)
  }, [router, selectedCompany])

  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)
  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const requisitionOptions = useOpt(requisitions, 'id', 'requisition_no')

  // Open modals
  const handleCreateClick = (type) => {
    if (type === 'free-form') {
      setShowCreateModal(true)
    } else if (type === 'from-requisition') {
      setShowCreateFromReqModal(true)
    }
  }



  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Inventory" title="Material Issue" message="Initializing module…" />
  }

  return (
    <PageAccessGuard featureName="material-issue" requiredAction="view">
      <PageTitle title="Material Issue" />

      <Row>
        <Col xl={12}>
          <div className="d-flex flex-column gap-3">
            <MaterialIssueFilters
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              company={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              projectOptions={projectOptions}
              warehouseOptions={warehouseOptions}
              requisitionOptions={requisitionOptions}
              statusOptions={statusOptions}
              canCreate={can.create}
              onCreateClick={handleCreateClick}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            {!selectedCompany && (
              <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-1 small d-flex align-items-start">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
                <span>Select a company to view and manage its material issues.</span>
              </div>
            )}

            <MaterialIssueTable
              dataList={dataList}
              loading={tableLoading}
              emptyText={selectedCompany ? 'No material issues found matching filters.' : 'Select a company to load material issues.'}
              onView={handleRowClick}
              onHistory={recordActions.recordHistoryModal.show}
              onDelete={recordActions.deleteConfirmModal.show}
              can={{ auditView: can.auditView, delete: can.delete }}
              pagination={pagination}
              pageNo={pageNo}
              pageSize={pageSize}
              patchUrl={patchUrl}
              searchText={searchText}
              setSearchText={setSearchText}
              company={selectedCompany}
            />
          </div>
        </Col>
      </Row>

      {/* Reusable Action Modals (Delete / History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />

      {/* Create Free-Form Modal */}
      <CreateFreeFormModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        companyId={selectedCompany}
      />

      {/* Create From Requisition Modal */}
      <CreateFromRequisitionModal
        show={showCreateFromReqModal}
        onHide={() => setShowCreateFromReqModal(false)}
        companyId={selectedCompany}
      />
    </PageAccessGuard>
  )
}

export default MaterialIssuePage

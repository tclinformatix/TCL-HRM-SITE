'use client'

import { useState, useEffect, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'

import SmartTableSection from '@/components/table/SmartTableSection'
import { materialIssueApi } from './utils/materialIssueApi'
import MaterialIssueFilters from './components/MaterialIssueFilters'
import { useMaterialIssueTable } from './hooks/useMaterialIssueTable'
import { CreateFreeFormModal, CreateFromRequisitionModal } from './components/MaterialIssueCreateModal'

const MaterialIssuePage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('material-issue')

  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')
  const project = searchParams.get('project') || ''
  const requisition = searchParams.get('requisition') || ''

  const {
    initLoading,
    companies,
    statuses,
    projects,
    warehouses,
    requisitions,
    costCenters,
  } = useModuleUtils(
    materialIssueApi.getUtils,
    {
      companies: [],
      statuses: {
 default: {},
key: 'material_issue_status' 
},
      projects: {
 default: [],
deps: [selectedCompany] 
},
      warehouses: {
 default: [],
deps: [selectedCompany, project, requisition] 
},
      requisitions: {
 default: [],
deps: [selectedCompany, project, requisition],
keepIf: requisition 
},
      costCenters: {
 default: [],
deps: [selectedCompany, project, requisition],
key: 'cost_centers' 
},
    },
    {
 companyId: selectedCompany,
setCompanyId: setSelectedCompany 
}
  )

  // Filters and URL state using global hook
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
    selectedCompany,
    setSelectedCompany,
    filterKeys: ['status', 'warehouse', 'project', 'requisition', 'date_from', 'date_to', 'is_reversed'],
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(materialIssueApi.list, {
    errorMessage: 'Failed to fetch material issue records.',
  })


  // Creation modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showCreateFromReqModal, setShowCreateFromReqModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Material Issue',
    basePath: '/inventory-management/material-issue',
    selectedCompany,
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

  const { columns, actions, searchPlaceholder } = useMaterialIssueTable({
    can: {
 auditView: can.auditView,
delete: can.delete 
},
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName="material-issue" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory"
        title="Material Issue"
        message="Initializing module…"
      >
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

            <SmartTableSection
              data={dataList}
              columns={columns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({
 page_size: String(size),
page: '1' 
})}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={selectedCompany}
              onRowClick={recordActions.handleView}
              emptyText="No material issues found matching filters."
              selectCompanyText="Select a company to load material issues."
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
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MaterialIssuePage

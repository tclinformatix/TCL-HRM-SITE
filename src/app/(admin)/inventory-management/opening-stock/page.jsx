'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useState, useEffect } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'

import { openingStockApi } from './utils/opening-stockApi'
import OpeningStockFilters from './components/OpeningStockFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useOpeningStockTableConfig } from './hooks/useOpeningStockTableConfig'
import OpeningStockCreateModal from './components/OpeningStockCreateModal'

const OpeningStockPage = () => {
  const searchParams = useSearchParams()

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('opening-stock', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'
  ])

  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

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
    filterKeys: ['status', 'project', 'warehouse', 'is_reversed'],
  })

  const {
    initLoading,
    companies,
    statuses,
  } = useModuleUtils(
    openingStockApi.getUtils,
    {
      companies: [],
      statuses: { default: {}, key: 'opening_stock_status' },
    },
    { companyId: selectedCompany, setCompanyId: setSelectedCompany, useParamsObject: true }
  )

  // Custom filter change to clear warehouse when project changes
  const handleCustomFilterChange = (key, value) => {
    if (key === 'project') {
      patchUrl({ project: value, warehouse: '', page: '1' })
    } else {
      handleFilterChange(key, value)
    }
  }

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(openingStockApi.list, {
    errorMessage: 'Failed to fetch opening stock records.',
  })

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Opening Stock',
    basePath: '/inventory-management/opening-stock',
    selectedCompany,
    deleteApiFn: openingStockApi.deleteStock,
    historyApiFn: openingStockApi.getHistory,
    modelHistoryApiFn: openingStockApi.getModelHistory,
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
  const projectField = useUtilsOptions(openingStockApi.getUtils, 'projects', {
    params: { company_id: selectedCompany }, enabled: !!selectedCompany,
    valueKey: 'project_code', labelKey: 'project_name', searchParam: 'project_search',
  })
  const warehouseField = useUtilsOptions(openingStockApi.getUtils, 'warehouses', {
    params: { company_id: selectedCompany, project_code: activeFilters?.project }, enabled: !!selectedCompany && !!activeFilters?.project,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const projectOptions = projectField.options
  const warehouseOptions = warehouseField.options

  const { columns, actions, searchPlaceholder } = useOpeningStockTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName="opening-stock" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory"
        title="Opening Stock"
        message="Initializing module…"
      >
        <PageTitle title="Opening Stock" />

        <Row>
          <Col xl={12}>
            <div className="d-flex flex-column gap-3">
              <OpeningStockFilters
                filters={activeFilters}
                onFilterChange={handleCustomFilterChange}
                onClearFilters={handleClearFilters}
                company={selectedCompany}
                companyOptions={companyOptions}
                onCompanyChange={handleCompanyChange}
                projectOptions={projectOptions}
                projectDropdown={projectField.dropdownProps}
                warehouseOptions={warehouseOptions}
                warehouseDropdown={warehouseField.dropdownProps}
                statusOptions={statusOptions}
                canCreate={can.create}
                onCreateClick={() => setShowCreateModal(true)}
                canAuditViewModel={can.auditViewModel}
                onOpenHistory={recordActions.modelHistoryModal.show}
              />

              <SmartTableSection
                data={dataList}
                columns={columns}
                actions={actions}
                can={can}
                searchPlaceholder={searchPlaceholder}
                pagination={pagination}
                tableLoading={tableLoading}
                searchText={searchText}
                onSearchChange={setSearchText}
                pageSize={pageSize}
                onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                onPageChange={(p) => patchUrl({ page: String(p) })}
                company={selectedCompany}
                onRowClick={recordActions.handleView}
                emptyText="No Opening Stock Records Found."
                selectCompanyText="Select A Company To Load Opening Stock Records."
              />
            </div>
          </Col>
        </Row>

        {/* Reusable Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />

        {/* Create Modal */}
        <OpeningStockCreateModal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          companyId={selectedCompany}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default OpeningStockPage

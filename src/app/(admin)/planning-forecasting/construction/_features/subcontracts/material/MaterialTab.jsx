'use client'

import { useModal } from '@/hooks/useModalView'
import { materialToScApi } from '../../../utils/constructionApi'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import MaterialsFilters from './components/MaterialsFilters'
import useMaterialsTableConfig from './hooks/useMaterialsTableConfig'
import CreateMaterialModal from './modals/CreateMaterialModal'

const MaterialTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-subcontracts')

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(materialToScApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      searchParam: 'project_search',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    subcontractor: {
      dependsOn: 'company',
      apiKey: 'vendor',
      queryParamKey: 'subcontractor_id',
      searchParam: 'vendor_search',
      label: 'Subcontractor',
      valueKey: 'id',
      labelKey: 'vendor_name',
    },
  })

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchMaterials,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return materialToScApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        subcontractor_id: activeFlts.subcontractor_id || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        subcontractor_id: activeFilters.subcontractor_id || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load material records.',
    }
  )

  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'MaterialIssueToSubcontractor',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: materialToScApi.remove,
    historyApiFn: materialToScApi.getHistory,
    modelHistoryApiFn: materialToScApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.item_ref || r.material_issue_ref || `#${r.id}`,
  })

  const load = () => fetchMaterials(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    createModal.show()
  }

  const { columns, actions } = useMaterialsTableConfig({
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    can,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Material Issued to SC" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Material Issued to Subcontractor"
      message="Checking permissions…"
    >
      <MaterialsFilters
        fields={fields}
        filterKeys={['project_code', 'subcontractor_id']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={onCreate}
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Material Issues List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search issue records..."
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        emptyText="No material issues yet."
        selectCompanyText="Select a company first to view material issues."
      />

      <CreateMaterialModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default MaterialTab

'use client'

import { useCallback, useState } from 'react'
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
import EditMaterialModal from './modals/EditMaterialModal'
import ViewMaterialModal from './modals/ViewMaterialModal'

const MaterialTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('subcontract-material')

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
    optionMaps,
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
    package: {
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'package',
      searchParam: 'subcontractor_package_search',
      label: 'Package',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
    },
    subcontractor: {
      dependsOn: 'company',
      apiKey: 'vendor',
      queryParamKey: 'subcontractor_id',
      searchParam: 'vendor_search',
      label: 'Subcontractor',
      valueKey: 'id',
      labelKey: (item) => item.supplier_name || item.name || item.vendor_code || item.display_name || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`,
    },
    work_order: {
      dependsOn: 'project',
      apiKey: 'work_order',
      queryParamKey: 'work_order_id',
      searchParam: 'work_order_search',
      label: 'Work Order',
      valueKey: 'id',
      labelKey: 'wo_no',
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
        package: activeFlts.package || undefined,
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
        package: activeFilters.package || undefined,
        subcontractor_id: activeFilters.subcontractor_id || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load material records.',
    }
  )

  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const [selectedMaterial, setSelectedMaterial] = useState(null)
  const [viewMaterialId, setViewMaterialId] = useState(null)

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

  const onViewDetails = useCallback((row) => {
    setViewMaterialId(row.id)
    viewModal.show()
  }, [viewModal])

  const onEditDetails = useCallback((row) => {
    setSelectedMaterial(row)
    editModal.show()
  }, [editModal])

  const { columns, actions } = useMaterialsTableConfig({
    onView: onViewDetails,
    onEdit: onEditDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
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
        filterKeys={['project_code', 'package', 'subcontractor_id']}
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
        onRowClick={onViewDetails}
        emptyText="No material issues yet."
        selectCompanyText="Select a company first to view material issues."
      />

      <CreateMaterialModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={load}
      />

      <EditMaterialModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          setSelectedMaterial(null)
        }}
        detail={selectedMaterial}
        onSaved={load}
      />

      <ViewMaterialModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide()
          setViewMaterialId(null)
        }}
        materialId={viewMaterialId}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default MaterialTab


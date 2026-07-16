'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import { subcontractPackageApi } from '../../../utils/constructionApi'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import PackagesFilters from './components/PackagesFilters'
import usePackagesTableConfig from './hooks/usePackagesTableConfig'
import CreatePackageModal from './modals/CreatePackageModal'

const PackagesTab = ({ companyId, projectOptions }) => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('subcontract-packages')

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
  } = useDependencyDropdowns(subcontractPackageApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
  })

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchPackages,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return subcontractPackageApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load subcontract packages.',
    }
  )

  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'SubcontractPackage',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: subcontractPackageApi.remove,
    historyApiFn: subcontractPackageApi.getHistory,
    modelHistoryApiFn: subcontractPackageApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.package_no || r.title || `#${r.id}`,
  })

  const load = () => fetchPackages(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    createModal.show()
  }

  const onViewDetails = useCallback((row) => {
    router.push(`/planning-forecasting/construction/packages/${row.id}`)
  }, [router])

  const { columns, actions } = usePackagesTableConfig({
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
    can,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Subcontract Packages" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Subcontract Packages"
      message="Checking permissions…"
    >
      <PackagesFilters
        fields={fields}
        filterKeys={['project_code', 'status']}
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
        label="Subcontract Packages List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search packages..."
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No packages yet."
        selectCompanyText="Select a company first to view packages."
      />

      <CreatePackageModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default PackagesTab

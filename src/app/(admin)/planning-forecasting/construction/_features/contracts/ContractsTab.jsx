'use client'

import { useCallback, useMemo, useState } from 'react'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { contractApi } from '../../utils/constructionApi'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import ContractFilters from './components/ContractFilters'
import useContractTableConfig from './hooks/useContractTableConfig'
import CreateContractModal from './modals/CreateContractModal'
import ContractDetailModal from './modals/ContractDetailModal'

const ContractsTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-contract')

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
    options,
    fetchers,
    patchUrl,
  } = useDependencyDropdowns(contractApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      responseKey: 'projects',
      searchParam: 'project_search',
      pageParam: 'projects_page',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    currency: {
      dependsOn: 'company',
      apiKey: 'currency',
      queryParamKey: 'currency_id',
      responseKey: 'currency',
      searchParam: 'currency_search',
      pageParam: 'currency_page',
      label: 'Currency',
      valueKey: 'id',
      labelKey: 'name',
    },
    cost_center: {
      dependsOn: 'company',
      apiKey: 'cost_center',
      queryParamKey: 'cost_center_id',
      responseKey: 'cost_center',
      searchParam: 'cost_center_search',
      pageParam: 'cost_center_page',
      label: 'Cost Center',
      valueKey: 'id',
      labelKey: 'cost_center_name',
    },
    contract_type: {
      apiKey: 'static',
      responseKey: 'contract_typer_choice',
      queryParamKey: 'contract_type',
      label: 'Contract Type',
      valueKey: 'id',
      labelKey: 'name',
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

  const staticUtils = useMemo(() => {
    const typer = {}
    const statusMap = {}
    ;(options.contract_type || []).forEach((o) => {
      typer[o.value] = o.label
    })
    ;(options.status || []).forEach((o) => {
      statusMap[o.value] = o.label
    })
    return {
      contract_typer_choice: typer,
      status: statusMap,
    }
  }, [options.contract_type, options.status])

  const handlePageChange = useCallback((newPage) => {
    patchUrl({ page: String(newPage) })
  }, [patchUrl])

  const handlePageSizeChange = useCallback((newSize) => {
    patchUrl({
      page_size: String(newSize),
      page: '1',
    })
  }, [patchUrl])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchContracts,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      if (!activeFlts.project_code) {
        return Promise.resolve({ results: [], count: 0, total_pages: 1, current_page: 1 })
      }
      return contractApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
        project_code: activeFlts.project_code || undefined,
        currency_id: activeFlts.currency_id || undefined,
        cost_center_id: activeFlts.cost_center_id || undefined,
        contract_type: activeFlts.contract_type || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        currency_id: activeFilters.currency_id || undefined,
        cost_center_id: activeFilters.cost_center_id || undefined,
        contract_type: activeFilters.contract_type || undefined,
        status: activeFilters.status || undefined,
        search: activeFilters.search || undefined,
      },
      autoFetch: !permissionsLoading,
      passAsObject: false,
      errorMessage: 'Failed to load contracts.',
    }
  )

  const [selected, setSelected] = useState(null)
  const createModal = useModal()
  const detailModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Contract',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: contractApi.remove,
    historyApiFn: contractApi.getHistory,
    modelHistoryApiFn: contractApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.contract_no || r.title || `#${r.id}`,
  })

  const load = () => fetchContracts(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    setSelected(null)
    createModal.show()
  }

  const onViewDetails = useCallback((row) => {
    setSelected(row)
    detailModal.show()
  }, [detailModal])

  const { columns, actions } = useContractTableConfig({
    onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    staticUtils,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Contracts" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Contracts"
      message="Checking permissions…"
    >
      <ContractFilters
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
        label="Contracts List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search by contract no, title, client name"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId && activeFilters.project_code}
        onRowClick={onViewDetails}
        emptyText="No contracts yet."
        selectCompanyText={!companyId ? "Select a company first." : "Select a project to view contracts."}
      />

      <CreateContractModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        staticUtils={staticUtils}
        onSaved={load}
      />

      <ContractDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        contractId={selected?.id}
        can={can}
        staticUtils={staticUtils}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default ContractsTab

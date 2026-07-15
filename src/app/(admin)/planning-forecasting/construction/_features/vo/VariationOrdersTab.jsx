'use client'

import { useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import { variationOrderApi } from '../../utils/constructionApi'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import VoFilters from './components/VoFilters'
import useVoTableConfig from './hooks/useVoTableConfig'
import CreateVoModal from './modals/CreateVoModal'

const VariationOrdersTab = ({ companyId }) => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('construction-vouchers')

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
    patchUrl,
  } = useDependencyDropdowns(variationOrderApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract',
      label: 'Contract',
      valueKey: 'id',
      labelKey: (item) => `${item.contract_no} — ${item.title}`,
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

  const optionMaps = useMemo(() => {
    const vo_type_choice = {}
    const status = {}
    ;(options.vo_type_choice || []).forEach((o) => {
      vo_type_choice[o.value] = o.label
    })
    ;(options.status || []).forEach((o) => {
      status[o.value] = o.label
    })
    return {
      vo_type_choice,
      status,
    }
  }, [options])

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
    fetchList: fetchVOs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return variationOrderApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
        contract: activeFlts.contract || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        contract: activeFilters.contract || undefined,
        status: activeFilters.status || undefined,
        search: activeFilters.search || undefined,
      },
      autoFetch: !permissionsLoading,
      passAsObject: false,
      errorMessage: 'Failed to load variation orders.',
    }
  )

  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'VariationOrder',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: variationOrderApi.remove,
    historyApiFn: variationOrderApi.getHistory,
    modelHistoryApiFn: variationOrderApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.vo_no || r.title || `#${r.id}`,
  })

  const load = () => fetchVOs(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    createModal.show()
  }

  const onViewDetails = useCallback((row) => {
    router.push(`/planning-forecasting/construction/vo/${row.id}`)
  }, [router])

  const { columns, actions } = useVoTableConfig({
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
    can,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Variation Orders" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Variation Orders"
      message="Checking permissions…"
    >
      <VoFilters
        fields={fields}
        filterKeys={['contract', 'status']}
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
        label="Variation Orders List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search by VO no, title"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No variation orders yet."
        selectCompanyText="Select a company first to view variation orders."
      />

      <CreateVoModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default VariationOrdersTab

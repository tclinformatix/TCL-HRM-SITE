'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'

import { assetFuelLogApi } from './utils/assetFuelLogApi'
import { useAssetFuelLogTableConfig } from './hooks/useAssetFuelLogTableConfig'
import AssetFuelLogFilters from './components/AssetFuelLogFilters'
import AssetFuelLogStats from './components/AssetFuelLogStats'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetFuelLogModal from './modals/AssetFuelLogModal'

const FEATURE_NAME = 'asset-fuel-log'

const AssetFuelLogPage = () => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')
  const [showStats, setShowStats] = useState(false)

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const {
    initLoading,
    companies = [],
    fuel_type: fuelTypeOptionsMap = {},
    fuel_unit: fuelUnitOptionsMap = {},
  } = useModuleUtils(
    assetFuelLogApi.getUtils,
    {
      companies: [],
      fuel_type: {},
      fuel_unit: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load fuel log options',
      useParamsObject: true,
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const assetFilterOptionsField = useUtilsOptions(assetFuelLogApi.getUtils, 'assets', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.asset_code})`,
  })
  const assetFilterOptions = assetFilterOptionsField.options
  const fuelTypeDropdownOptions = useOpt(fuelTypeOptionsMap)
  const fuelUnitDropdownOptions = useOpt(fuelUnitOptionsMap)
  const supplierDropdownOptionsField = useUtilsOptions(assetFuelLogApi.getUtils, 'suppliers', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: 'supplier_name',
  })
  const supplierDropdownOptions = supplierDropdownOptionsField.options

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['asset_id', 'fuel_type', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list & totals ─────────────────────────────────────────
  const [grandTotalCost, setGrandTotalCost] = useState(0)
  const [filteredTotalCost, setFilteredTotalCost] = useState(0)

  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetFuelLogApi.get(companyId, size, pageNum, filters)
    setGrandTotalCost(data.grand_total_cost || 0)
    setFilteredTotalCost(data.filtered_total_cost || 0)
    return data
  }, [])

  const {
    dataList: logs,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchLogs,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch fuel logs.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchLogs(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchLogs, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Fuel Log',
    basePath: '/asset-management/asset-fuel-log',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetFuelLogApi.delete,
    historyApiFn: assetFuelLogApi.getHistory,
    modelHistoryApiFn: () => assetFuelLogApi.getHistory(null),
    onDeleteSuccess: () => {
      fetchLogs(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => `Fuel entry of value $${row?.total_cost} for ${row?.asset_code}`,
  })

  // ── Create Modal state & handlers ─────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        await assetFuelLogApi.create(payload)
        showToast('Fuel log created successfully.', 'success')
        setShowCreateModal(false)
        fetchLogs(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to save fuel log.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchLogs],
  )

  const canResetFilter = useMemo(
    () => Boolean(activeFilters.asset_id || activeFilters.fuel_type || activeFilters.date_from || activeFilters.date_to || activeFilters.search),
    [activeFilters],
  )

  // Table Columns & Actions
  const { columns, actions } = useAssetFuelLogTableConfig({
    assets: assetFilterOptions,
    fuelTypes: fuelTypeOptionsMap,
    router,
    company,
    onView: recordActions.handleView,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Asset Management"
        title="Asset Fuel Logs"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Fuel Logs" />

        <Row>
          <Col xl={12}>
            <AssetFuelLogFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              assetDropdown={assetFilterOptionsField.dropdownProps}
              fuelTypeOptions={fuelTypeDropdownOptions}
              filters={{
                asset_id: activeFilters.asset_id || '',
                fuel_type: activeFilters.fuel_type || '',
                date_from: activeFilters.date_from || '',
                date_to: activeFilters.date_to || '',
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateLog={() => setShowCreateModal(true)}
              onOpenHistory={recordActions.modelHistoryModal.show}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats(!showStats)}
                />
              }
            />

            {company && (
              <AssetFuelLogStats
                grandTotalCost={grandTotalCost}
                filteredTotalCost={filteredTotalCost}
                loading={tableLoading}
                isOpen={showStats}
                onClose={() => setShowStats(false)}
              />
            )}

            <SmartTableSection
              title="Asset Fuel Logs"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={logs}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by asset name, fuel type, slip no…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Fuel Logs Found."
              selectCompanyText="Select A Company To Load Asset Fuel Logs."
              emptyAction={
                can.create
                  ? {
                      label: 'Create Fuel Log',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => setShowCreateModal(true),
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetFuelLogModal
          show={showCreateModal}
          assetOptions={assetFilterOptions}
          assetDropdown={assetFilterOptionsField.dropdownProps}
          fuelTypeOptions={fuelTypeDropdownOptions}
          fuelUnitOptions={fuelUnitDropdownOptions}
          supplierOptions={supplierDropdownOptions}
          supplierDropdown={supplierDropdownOptionsField.dropdownProps}
          log={null}
          defaultAssetId={activeFilters.asset_id || ''}
          onHide={() => {
            setShowCreateModal(false)
          }}
          onSave={handleSave}
          submitting={submitting}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetFuelLogPage

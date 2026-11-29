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

import { assetMeterReadingApi } from './utils/assetMeterReadingApi'
import { useAssetMeterReadingTableConfig } from './hooks/useAssetMeterReadingTableConfig'
import AssetMeterReadingFilters from './components/AssetMeterReadingFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetMeterReadingModal from './modals/AssetMeterReadingModal'

const FEATURE_NAME = 'asset-meter-reading'

const AssetMeterReadingPage = () => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const {
    initLoading,
    companies = [],
    meter_type: meterTypeOptionsMap = {},
  } = useModuleUtils(
    assetMeterReadingApi.getUtils,
    {
      companies: [],
      meter_type: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load meter reading options',
      useParamsObject: true,
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const assetFilterOptionsField = useUtilsOptions(assetMeterReadingApi.getUtils, 'assets', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.asset_code})`,
  })
  const assetFilterOptions = assetFilterOptionsField.options
  const meterTypeDropdownOptions = useOpt(meterTypeOptionsMap)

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
    filterKeys: ['asset_id', 'meter_type', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetMeterReadingApi.get(companyId, size, pageNum, filters)
    return data
  }, [])

  const {
    dataList: readings,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchReadings,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch meter readings.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchReadings(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchReadings, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Meter Reading',
    basePath: '/asset-management/asset-meter-reading',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetMeterReadingApi.delete,
    historyApiFn: assetMeterReadingApi.getHistory,
    modelHistoryApiFn: () => assetMeterReadingApi.getHistory(null),
    onDeleteSuccess: () => {
      fetchReadings(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => `Reading: ${row?.reading_value} for ${row?.asset_code}`,
  })

  // ── Create Modal state & handlers ─────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        await assetMeterReadingApi.create(payload)
        showToast('Meter reading created successfully.', 'success')
        setShowCreateModal(false)
        fetchReadings(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to save meter reading.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchReadings],
  )

  const canResetFilter = useMemo(
    () => Boolean(activeFilters.asset_id || activeFilters.meter_type || activeFilters.date_from || activeFilters.date_to || activeFilters.search),
    [activeFilters],
  )

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  // Table Columns & Actions
  const { columns, actions } = useAssetMeterReadingTableConfig({
    assets: assetFilterOptions,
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
        title="Asset Meter Readings"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Meter Readings" />

        <Row>
          <Col xl={12}>
            <AssetMeterReadingFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              assetDropdown={assetFilterOptionsField.dropdownProps}
              meterTypeOptions={meterTypeDropdownOptions}
              filters={{
                asset_id: activeFilters.asset_id || '',
                meter_type: activeFilters.meter_type || '',
                date_from: activeFilters.date_from || '',
                date_to: activeFilters.date_to || '',
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateReading={() => setShowCreateModal(true)}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="Asset Meter Readings"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={readings}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by asset code, meter type…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Meter Readings Found."
              selectCompanyText="Select A Company To Load Asset Meter Readings."
              emptyAction={
                can.create
                  ? {
                      label: 'Create Reading',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => setShowCreateModal(true),
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetMeterReadingModal
          show={showCreateModal}
          companyName={companyName}
          assetOptions={assetFilterOptions}
          assetDropdown={assetFilterOptionsField.dropdownProps}
          meterTypeOptions={meterTypeDropdownOptions}
          reading={null}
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

export default AssetMeterReadingPage

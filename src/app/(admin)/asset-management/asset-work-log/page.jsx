'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { assetWorkLogApi } from './utils/assetWorkLogApi'
import { useAssetWorkLogTableConfig } from './hooks/useAssetWorkLogTableConfig'
import AssetWorkLogFilters from './components/AssetWorkLogFilters'
import AssetWorkLogStats from './components/AssetWorkLogStats'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetWorkLogModal from './modals/AssetWorkLogModal'

// Nested Modals for inline creation requirements
import AssetMeterReadingModal from '@/app/(admin)/asset-management/asset-meter-reading/modals/AssetMeterReadingModal'
import AssetFuelLogModal from '@/app/(admin)/asset-management/asset-fuel-log/modals/AssetFuelLogModal'
import { assetMeterReadingApi } from '@/app/(admin)/asset-management/asset-meter-reading/utils/assetMeterReadingApi'
import { assetFuelLogApi } from '@/app/(admin)/asset-management/asset-fuel-log/utils/assetFuelLogApi'

const FEATURE_NAME = 'asset-work-log'

const EMPTY_WORK_LOG_FORM = {
  asset: '',
  asset_meter_reading: '',
  asset_fuel_reading: '',
  work_date: '',
  start_time: '',
  end_time: '',
  start_meter: '',
  end_meter: '',
  project: '',
  cost_center: '',
  operator: '',
  work_description: '',
  remarks: '',
}

const AssetWorkLogPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')
  const [showStats, setShowStats] = useState(false)

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyId) => {
    const response = await assetWorkLogApi.getUtils(companyId || null)
    return response
  }, [])

  const {
    initLoading,
    refetch,
    companies = [],
    assets = [],
    projects = [],
    cost_centers: costCenters = [],
    operators = [],
  } = useModuleUtils(
    fetchUtils,
    {
      companies: [],
      assets: { default: [], deps: [company] },
      projects: { default: [], deps: [company] },
      cost_centers: { default: [], deps: [company] },
      operators: { default: [], deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load options',
    }
  )

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const assetFilterOptions = useOpt(assets, 'id', (item) => `${item.name} (${item.asset_code})`)
  const projectDropdownOptions = useOpt(projects, 'project_code', 'project_name')
  const costCenterDropdownOptions = useOpt(costCenters, 'id', 'cost_center_name')
  const operatorDropdownOptions = useOpt(operators, 'id', (item) => item.operator_name || `Operator ID: ${item.id}`)

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['asset_id', 'project_id', 'operator_id', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const [grandTotalHours, setGrandTotalHours] = useState(0)
  const [filteredTotalHours, setFilteredTotalHours] = useState(0)

  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetWorkLogApi.get(companyId, size, pageNum, filters)
    setGrandTotalHours(data.grand_total_run_hours || 0)
    setFilteredTotalHours(data.filtered_total_run_hours || 0)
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
    errorMessage: 'Failed to fetch work logs.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchLogs(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchLogs, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Work Log',
    basePath: '/asset-management/asset-work-log',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetWorkLogApi.delete,
    historyApiFn: assetWorkLogApi.getHistory,
    modelHistoryApiFn: () => assetWorkLogApi.getHistory(null),
    onDeleteSuccess: () => {
      fetchLogs(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => `Work log for ${row?.asset_code} on ${row?.work_date}`,
  })

  // ── Create Modal state & handlers ─────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [workLogFormData, setWorkLogFormData] = useState(EMPTY_WORK_LOG_FORM)

  const handleOpenCreateModal = useCallback(() => {
    setWorkLogFormData({
      ...EMPTY_WORK_LOG_FORM,
      asset: activeFilters.asset_id ? String(activeFilters.asset_id) : '',
    })
    setShowCreateModal(true)
  }, [activeFilters.asset_id])

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        await assetWorkLogApi.create(payload)
        showToast('Work log created successfully.', 'success')
        setShowCreateModal(false)
        fetchLogs(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to save work log.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchLogs],
  )

  // ── Nested Modal Inline Creation triggers & handlers ──────────────────────
  const [showNestedMeterModal, setShowNestedMeterModal] = useState(false)
  const [showNestedFuelModal, setShowNestedFuelModal] = useState(false)
  const [nestedAssetId, setNestedAssetId] = useState('')
  const [nestedMeterUtils, setNestedMeterUtils] = useState({ meter_type: {} })
  const [nestedFuelUtils, setNestedFuelUtils] = useState({ fuel_type: {}, fuel_unit: {}, suppliers: [] })

  const handleTriggerNestedMeter = useCallback(async (selectedAssetVal) => {
    setNestedAssetId(selectedAssetVal)
    try {
      const utils = await assetMeterReadingApi.getUtils(company)
      setNestedMeterUtils(utils)
      setShowCreateModal(false)
      setShowNestedMeterModal(true)
    } catch (err) {
      showToast('Failed to load meter options.', 'danger')
    }
  }, [company])

  const handleTriggerNestedFuel = useCallback(async (selectedAssetVal) => {
    setNestedAssetId(selectedAssetVal)
    try {
      const utils = await assetFuelLogApi.getUtils(company)
      setNestedFuelUtils(utils)
      setShowCreateModal(false)
      setShowNestedFuelModal(true)
    } catch (err) {
      showToast('Failed to load fuel options.', 'danger')
    }
  }, [company])

  const handleNestedMeterSave = useCallback(async (payload) => {
    setSubmitting(true)
    try {
      await assetMeterReadingApi.create(payload)
      showToast('Meter reading created successfully!', 'success')
      setShowNestedMeterModal(false)
      refetch()
      setShowCreateModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to create meter reading.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [refetch])

  const handleNestedFuelSave = useCallback(async (payload) => {
    setSubmitting(true)
    try {
      await assetFuelLogApi.create(payload)
      showToast('Fuel log created successfully!', 'success')
      setShowNestedFuelModal(false)
      refetch()
      setShowCreateModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to create fuel log.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [refetch])

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  const canResetFilter = useMemo(
    () => Boolean(activeFilters.asset_id || activeFilters.project_id || activeFilters.operator_id || activeFilters.date_from || activeFilters.date_to || activeFilters.search),
    [activeFilters],
  )

  const { columns, actions } = useAssetWorkLogTableConfig({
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
        title="Asset Work Logs"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Work Logs" />

        <Row>
          <Col xl={12}>
            <AssetWorkLogFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              projectOptions={projectDropdownOptions}
              operatorOptions={operatorDropdownOptions}
              filters={{
                asset_id: activeFilters.asset_id || '',
                project_id: activeFilters.project_id || '',
                operator_id: activeFilters.operator_id || '',
                date_from: activeFilters.date_from || '',
                date_to: activeFilters.date_to || '',
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateLog={handleOpenCreateModal}
              onOpenHistory={recordActions.modelHistoryModal.show}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats(!showStats)}
                />
              }
            />

            {company && (
              <AssetWorkLogStats
                grandTotalHours={grandTotalHours}
                filteredTotalHours={filteredTotalHours}
                loading={tableLoading}
                isOpen={showStats}
                onClose={() => setShowStats(false)}
              />
            )}

            <SmartTableSection
              title="Asset Work Logs"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={logs}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by asset name, asset code, project name, operator name…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyAction={
                can.create
                  ? {
                      label: 'Create Work Log',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: handleOpenCreateModal,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        {/* Create Work Log Modal */}
        <AssetWorkLogModal
          show={showCreateModal}
          company={company}
          assetOptions={assetFilterOptions}
          projectOptions={projectDropdownOptions}
          costCenterOptions={costCenterDropdownOptions}
          operatorOptions={operatorDropdownOptions}
          log={null}
          formData={workLogFormData}
          setFormData={setWorkLogFormData}
          onHide={() => {
            setShowCreateModal(false)
          }}
          onSave={handleSave}
          submitting={submitting}
          onTriggerCreateMeterReading={handleTriggerNestedMeter}
          onTriggerCreateFuelLog={handleTriggerNestedFuel}
        />

        {/* Nested Reading Creation Modal */}
        <AssetMeterReadingModal
          show={showNestedMeterModal}
          companyName={companyName}
          assetOptions={assets.map((item) => ({
            value: String(item.id),
            label: `${item.name} (${item.asset_code})`,
            asset_code: item.asset_code,
            name: item.name,
          }))}
          meterTypeOptions={Object.entries(nestedMeterUtils?.meter_type || {}).map(([value, label]) => ({ value, label }))}
          reading={null}
          defaultAssetId={nestedAssetId}
          onHide={() => {
            setShowNestedMeterModal(false)
            setShowCreateModal(true)
          }}
          onSave={handleNestedMeterSave}
          submitting={submitting}
          error={null}
        />

        {/* Nested Fuel Creation Modal */}
        <AssetFuelLogModal
          show={showNestedFuelModal}
          assetOptions={assets.map((item) => ({
            value: String(item.id),
            label: `${item.name} (${item.asset_code})`,
            asset_code: item.asset_code,
            name: item.name,
          }))}
          fuelTypeOptions={Object.entries(nestedFuelUtils?.fuel_type || {}).map(([value, label]) => ({ value, label }))}
          fuelUnitOptions={Object.entries(nestedFuelUtils?.fuel_unit || {}).map(([value, label]) => ({ value, label }))}
          supplierOptions={(nestedFuelUtils?.suppliers || []).map((item) => ({ value: String(item.id), label: item.supplier_name }))}
          log={null}
          defaultAssetId={nestedAssetId}
          onHide={() => {
            setShowNestedFuelModal(false)
            setShowCreateModal(true)
          }}
          onSave={handleNestedFuelSave}
          submitting={submitting}
          error={null}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetWorkLogPage

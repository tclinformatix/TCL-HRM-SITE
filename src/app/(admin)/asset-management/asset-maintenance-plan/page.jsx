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

import { assetMaintenancePlanApi } from './utils/assetMaintenancePlanApi'
import { useAssetMaintenancePlanTableConfig } from './hooks/useAssetMaintenancePlanTableConfig'
import AssetMaintenancePlanFilters from './components/AssetMaintenancePlanFilters'
import AssetMaintenancePlanStats from './components/AssetMaintenancePlanStats'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetMaintenancePlanModal from './modals/AssetMaintenancePlanModal'

const FEATURE_NAME = 'asset-maintenance-plan'

const AssetMaintenancePlanPage = () => {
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
    asset_maintainance_plan_status: statusOptionsMap = {},
  } = useModuleUtils(
    assetMaintenancePlanApi.getUtils,
    {
      companies: [],
      asset_maintainance_plan_status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load maintenance plan options',
      useParamsObject: true,
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const assetFilterOptionsField = useUtilsOptions(assetMaintenancePlanApi.getUtils, 'assets', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.asset_code})`,
  })
  const assetFilterOptions = assetFilterOptionsField.options
  const statusDropdownOptions = useOpt(statusOptionsMap)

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
    filterKeys: ['asset_id', 'active', 'status'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetMaintenancePlanApi.get(companyId, size, pageNum, filters)
    return data
  }, [])

  const {
    dataList: plans,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchPlans,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch maintenance plans.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchPlans(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchPlans, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Maintenance Plan',
    basePath: '/asset-management/asset-maintenance-plan',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetMaintenancePlanApi.delete,
    historyApiFn: assetMaintenancePlanApi.getHistory,
    modelHistoryApiFn: () => assetMaintenancePlanApi.getHistory(null),
    onDeleteSuccess: () => {
      fetchPlans(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => row?.name,
  })

  // ── Create/Edit Modal state ───────────────────────────────────────────────
  const [showFormModal, setShowFormModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(null)

  // Handle Save (Create & Edit)
  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        if (selectedPlan) {
          await assetMaintenancePlanApi.update(selectedPlan.id, payload)
          showToast('Maintenance plan updated successfully.', 'success')
        } else {
          await assetMaintenancePlanApi.create({ ...payload, company })
          showToast('Maintenance plan created successfully.', 'success')
        }
        setShowFormModal(false)
        setSelectedPlan(null)
        fetchPlans(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to save maintenance plan.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, selectedPlan, fetchPlans, pageNo, pageSize, activeFilters],
  )

  const canResetFilter = useMemo(
    () => Boolean(activeFilters.asset_id || activeFilters.active || activeFilters.status || activeFilters.search),
    [activeFilters],
  )

  // Dynamic calculated stats for dashboard
  const stats = useMemo(() => {
    const total = pagination.totalRecords
    const active = plans.filter((p) => p.active).length
    const inactive = plans.filter((p) => !p.active).length
    return { total, active, inactive }
  }, [plans, pagination])

  // Table Columns & Actions
  const { columns, actions } = useAssetMaintenancePlanTableConfig({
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
        title="Asset Maintenance Plans"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Maintenance Plans" />

        <Row>
          <Col xl={12}>
            <AssetMaintenancePlanFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              assetDropdown={assetFilterOptionsField.dropdownProps}
              statusOptions={statusDropdownOptions}
              filters={{
                asset_id: activeFilters.asset_id || '',
                active: activeFilters.active || '',
                status: activeFilters.status || '',
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreatePlan={() => {
                setSelectedPlan(null)
                setShowFormModal(true)
              }}
              onOpenHistory={recordActions.modelHistoryModal.show}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats(!showStats)}
                />
              }
            />

            {company && (
              <AssetMaintenancePlanStats
                totalPlans={stats.total}
                activePlans={stats.active}
                inactivePlans={stats.inactive}
                loading={tableLoading}
                isOpen={showStats}
                onClose={() => setShowStats(false)}
              />
            )}

            <SmartTableSection
              title="Asset Maintenance Plans"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={plans}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by name, asset name, asset code, status…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Maintenance Plans Found."
              selectCompanyText="Select A Company To Load Asset Maintenance Plans."
              emptyAction={
                can.create
                  ? {
                      label: 'Create Maintenance Plan',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => {
                        setSelectedPlan(null)
                        setShowFormModal(true)
                      },
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetMaintenancePlanModal
          show={showFormModal}
          assetOptions={assetFilterOptions}
          assetDropdown={assetFilterOptionsField.dropdownProps}
          log={selectedPlan}
          onHide={() => {
            setShowFormModal(false)
            setSelectedPlan(null)
          }}
          onSave={handleSave}
          submitting={submitting}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetMaintenancePlanPage

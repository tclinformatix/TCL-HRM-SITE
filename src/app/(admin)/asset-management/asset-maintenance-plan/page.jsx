'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import useOpt from '@/hooks/useOpt'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'

import { assetMaintenancePlanApi } from './utils/assetMaintenancePlanApi'
import { useAssetMaintenancePlanTableConfig } from './hooks/useAssetMaintenancePlanTableConfig'
import AssetMaintenancePlanFilters from './components/AssetMaintenancePlanFilters'
import AssetMaintenancePlanStats from './components/AssetMaintenancePlanStats'
import AssetMaintenancePlanTableSection from './components/AssetMaintenancePlanTableSection'
import AssetMaintenancePlanModal from './modals/AssetMaintenancePlanModal'

const AssetMaintenancePlanPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // Permissions check for feature: asset-maintenance-plan
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-maintenance-plan', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const historyModal = useModal()
  const recordHistory = useModal()

  // Filters from URL
  const assetId = searchParams.get('asset_id') || ''
  const planActive = searchParams.get('active') || ''
  const planStatus = searchParams.get('status') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Local States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [statusOptionsMap, setStatusOptionsMap] = useState({})

  const [plans, setPlans] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [searchText, setSearchText] = useState(searchTextFromUrl)

  // Create / Edit Modals
  const [showFormModal, setShowFormModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')

  // Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  useEffect(() => {
    document.title = companyName ? `Maintenance Plans - ${companyName} - NEXORA` : 'Maintenance Plans - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch plans
  const fetchPlans = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetMaintenancePlanApi.get(companyId, size, page, filters)
        setPlans(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch maintenance plans.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
  )

  // Fetch utils for dropdowns (assets, status)
  const loadOptions = useCallback(
    async (companyId) => {
      if (!companyId) {
        setAssets([])
        setStatusOptionsMap({})
        return
      }

      try {
        const utils = await assetMaintenancePlanApi.getUtils(companyId)
        setAssets(Array.isArray(utils?.assets) ? utils.assets : [])
        setStatusOptionsMap(utils?.asset_maintainance_plan_status || {})
      } catch (err) {
        setAssets([])
        setStatusOptionsMap({})
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    },
    [],
  )

  // Initialize companies and default selection
  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetMaintenancePlanApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Handle company change
  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setPlans([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['asset_id', 'active', 'status', 'search', 'page'])
    },
    [loadOptions, patchUrl],
  )

  // Active filters
  const activeFilters = useMemo(() => {
    const filters = {}
    if (assetId) filters.asset_id = assetId
    if (planActive) filters.active = planActive
    if (planStatus) filters.status = planStatus
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [assetId, planActive, planStatus, searchTextFromUrl])

  // Options formatting
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const assetFilterOptions = useMemo(
    () => assets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})`, name: item.name, asset_code: item.asset_code })),
    [assets],
  )

  const statusDropdownOptions = useMemo(
    () => Object.entries(statusOptionsMap || {}).map(([value, label]) => ({ value, label })),
    [statusOptionsMap],
  )

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['asset_id', 'active', 'status', 'search', 'page'])
  }, [patchUrl])

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const canResetFilter = useMemo(
    () => Boolean(assetId || planActive || planStatus || searchTextFromUrl),
    [assetId, planActive, planStatus, searchTextFromUrl],
  )

  // Fetch plans with debounce
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchPlans(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchPlans, initLoading])

  // Debounce search text updates to URL
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handlePageSizeChange = useCallback(
    (size) => {
      patchUrl({ page_size: String(size), page: '1' })
    },
    [patchUrl],
  )

  // Handle Save (Create & Edit)
  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')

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
        await fetchPlans(company, page, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to save maintenance plan.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, selectedPlan, fetchPlans, page, pageSize, activeFilters],
  )

  // Handle Delete
  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedPlan?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetMaintenancePlanApi.delete(selectedPlan.id)
      setShowDeleteModal(false)
      setSelectedPlan(null)
      showToast('Maintenance plan deleted successfully.', 'success')
      await fetchPlans(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete maintenance plan.')
    } finally {
      setDeleting(false)
    }
  }, [selectedPlan, fetchPlans, company, page, pageSize, activeFilters])

  const handleRowClick = useCallback(
    (plan) => {
      router.push(`/asset-management/asset-maintenance-plan/${plan.id}?company=${company}`)
    },
    [router, company],
  )

  const handleEdit = useCallback((plan) => {
    setSelectedPlan(plan)
    setShowFormModal(true)
  }, [])

  // Get table columns and row actions
  const { columns, actions } = useAssetMaintenancePlanTableConfig({
    can,
    assets: assets,
    router,
    company,
    setDeleteError,
    setShowDeleteModal,
    setSelectedPlan,
    recordHistory,
    onEdit: handleEdit,
  })

  // Dynamic calculated stats for dashboard
  const stats = useMemo(() => {
    const total = pagination.totalRecords
    const active = plans.filter((p) => p.active).length
    const inactive = plans.filter((p) => !p.active).length
    return { total, active, inactive }
  }, [plans, pagination])

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="Asset Maintenance Plans" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset-maintenance-plan" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Maintenance Plans" />

        <Row>
          <Col xl={12}>
            <AssetMaintenancePlanFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              statusOptions={statusDropdownOptions}
              filters={{
                asset_id: assetId,
                active: planActive,
                status: planStatus,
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
              onOpenHistory={historyModal.show}
            />

            {company && (
              <AssetMaintenancePlanStats
                totalPlans={stats.total}
                activePlans={stats.active}
                inactivePlans={stats.inactive}
                loading={tableLoading}
              />
            )}

            <AssetMaintenancePlanTableSection
              data={plans}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={handleRowClick}
              rowClassName="entity-list-row"
              emptyAction={() => {
                setSelectedPlan(null)
                setShowFormModal(true)
              }}
            />
          </Col>
        </Row>

        {/* Create/Edit Modal */}
        <AssetMaintenancePlanModal
          show={showFormModal}
          assetOptions={assetFilterOptions}
          log={selectedPlan}
          onHide={() => {
            setShowFormModal(false)
            setSelectedPlan(null)
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
        />

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setSelectedPlan(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Maintenance Plan"
          message="Are you sure you want to delete this maintenance plan?"
          itemName={selectedPlan?.name || ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Single Record Audit History Modal */}
        {selectedPlan && (
          <RecordHistoryModal
            show={recordHistory.open}
            onHide={() => {
              recordHistory.hide()
              setSelectedPlan(null)
            }}
            modelName="Asset Maintenance Plan"
            fetchData={() => assetMaintenancePlanApi.getHistory(selectedPlan.id)}
          />
        )}

        {/* Global/Model Audit History Modal */}
        <HistoryViewModal
          show={historyModal.open}
          fetchData={assetMaintenancePlanApi.getHistory}
          onHide={historyModal.hide}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetMaintenancePlanPage

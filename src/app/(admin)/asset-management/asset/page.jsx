'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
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

import { assetApi } from './utils/assetApi'
import AssetFilters from './components/AssetFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetModal from './modals/AssetModal'
import { useAssetTableConfig } from './hooks/useAssetTableConfig'

const FEATURE_NAME = 'asset'

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const toStatusOptionsFromUtils = (utils) => {
  const raw = utils?.asset_status || utils?.asset_statuses || utils?.status || utils?.statuses || utils?.asset_status_options || utils?.status_options

  if (!raw) return []

  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (!item) return null
        if (typeof item === 'string') return { value: item, label: toStatusLabel(item) }
        if (typeof item === 'object' && item.value) return { value: String(item.value), label: item.label || toStatusLabel(item.value) }
        return null
      })
      .filter(Boolean)
  }

  if (typeof raw === 'object') {
    return Object.entries(raw).map(([value, label]) => ({ value: String(value), label: String(label || toStatusLabel(value)) }))
  }

  return []
}

const AssetPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const autoOpenCreateHandledRef = useRef(false)

  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')
  const categoryId = searchParams.get('category_id') || ''

  // Static choices + companies on mount
  const {
    initLoading,
    companies = [],
    asset_status = {},
  } = useModuleUtils(
    assetApi.getUtils,
    {
      companies: [],
      asset_status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load asset options',
      useParamsObject: true,
    }
  )

  // Paginated, server-searchable pickers (asset/utils keys)
  const categoryField = useUtilsOptions(assetApi.getUtils, 'asset_categories', {
    params: { company_id: company }, enabled: !!company, labelKey: 'name',
  })
  const subCategoryField = useUtilsOptions(assetApi.getUtils, 'asset_sub_categories', {
    params: { company_id: company, category_id: categoryId }, enabled: !!company && !!categoryId, labelKey: 'name',
  })
  const locationField = useUtilsOptions(assetApi.getUtils, 'locations', {
    params: { company_id: company }, enabled: !!company, labelKey: 'location_name',
  })
  const projectField = useUtilsOptions(assetApi.getUtils, 'projects', {
    params: { company_id: company },
enabled: !!company,
valueKey: 'code',
    labelKey: (item) => `${item.name} (${item.code})`,
searchParam: 'project_search',
  })
  const employeeField = useUtilsOptions(assetApi.getUtils, 'employees', {
    params: { company_id: company },
enabled: !!company,
valueKey: 'employee_id',
    labelKey: (item) => `${item.employee_full_name} (${item.employee_id})`,
searchParam: 'employee_search',
  })
  const asset_categories = categoryField.options
  const asset_sub_categories = subCategoryField.options

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusFilterOptions = useMemo(
    () => toStatusOptionsFromUtils({ asset_status }),
    [asset_status],
  )
  const filterCategoryOptions = categoryField.options
  const filterSubCategoryOptions = subCategoryField.options
  const locationFilterOptions = locationField.options
  const projectFilterOptions = projectField.options
  const employeeFilterOptions = employeeField.options

  // 3. Filters setup
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange: baseHandleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['status', 'category_id', 'sub_category_id', 'current_location_id', 'project_code', 'custodian_employee_id'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // Override to handle sub_category clearing when category changes
  const handleFilterChange = useCallback((key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
    } else {
      baseHandleFilterChange(key, value)
    }
  }, [baseHandleFilterChange, patchUrl])

  useEffect(() => {
    if (!activeFilters.sub_category_id) return
    if (asset_sub_categories.length === 0) return

    const selectedSubCategory = asset_sub_categories.find((item) => String(item.id) === String(activeFilters.sub_category_id))
    if (!selectedSubCategory || (categoryId && String(selectedSubCategory.category_id ?? selectedSubCategory.category) !== String(categoryId))) {
      patchUrl({}, ['sub_category_id'])
    }
  }, [activeFilters.sub_category_id, categoryId, asset_sub_categories, patchUrl])

  // 4. Fetch Paginated List
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    return assetApi.get(companyId, size, pageNum, filters)
  }, [])

  const {
    dataList: assets,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchAssets,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch assets.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchAssets(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchAssets, initLoading])

  // Modals & Record Actions Setup
  const recordActions = useRecordActions({
    modelName: 'Asset',
    basePath: '/asset-management/asset',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetApi.delete,
    historyApiFn: assetApi.getHistory,
    modelHistoryApiFn: assetApi.getModelHistory,
    onDeleteSuccess: () => fetchAssets(company, pageNo, pageSize, activeFilters),
    recordLabel: (row) => row?.name,
  })

  // Creation modal state & action
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const createModalCategoryId = searchParams.get('create_category_id') || categoryId || ''
  const createModalSubCategoryId = searchParams.get('create_sub_category_id') || activeFilters.sub_category_id || ''

  useEffect(() => {
    const shouldOpenCreate = searchParams.get('open_create') === '1'
    if (!shouldOpenCreate || autoOpenCreateHandledRef.current) return
    if (!can.create || permissionsLoading || initLoading) return

    autoOpenCreateHandledRef.current = true
    setShowCreateModal(true)

    patchUrl({}, ['open_create', 'create_category_id', 'create_sub_category_id'])
  }, [can.create, permissionsLoading, initLoading, pathname, searchParams, patchUrl])

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        const created = await assetApi.create(payload)
        const createdAssetId = created?.id ?? created?.asset?.id ?? created?.data?.id

        setShowCreateModal(false)

        if (createdAssetId) {
          router.push(`/asset-management/asset/${createdAssetId}?company=${company}`)
          return
        }

        showToast('Asset created successfully.', 'success')
        await fetchAssets(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to create asset.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, fetchAssets, pageNo, pageSize, activeFilters, router],
  )

  const { columns, actions } = useAssetTableConfig({
    setSelectedAsset: recordActions.setSelectedRecord,
    setDeleteError: () => {},
    setShowDeleteModal: recordActions.deleteConfirmModal.show,
    recordHistory: recordActions.recordHistoryModal,
    router,
    company
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Asset Management"
        title="Assets"
      >
        <PageTitle title="Assets" />

        <Row>
          <Col xl={12}>
            <AssetFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              categoryDropdown={categoryField.dropdownProps}
              subCategoryOptions={filterSubCategoryOptions}
              subCategoryDropdown={subCategoryField.dropdownProps}
              locationOptions={locationFilterOptions}
              locationDropdown={locationField.dropdownProps}
              projectOptions={projectFilterOptions}
              projectDropdown={projectField.dropdownProps}
              custodianOptions={employeeFilterOptions}
              custodianDropdown={employeeField.dropdownProps}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateAsset={() => setShowCreateModal(true)}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="Assets"
              titleIcon="solar:box-broken"
              company={company}
              data={assets}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Status, Category, Sub-category, asset code, asset name, location name, project name, custodian…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Assets Found."
              selectCompanyText="Select A Company To Load Assets."
              emptyAction={
                can.create
                  ? {
                      label: 'Create Asset',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => setShowCreateModal(true),
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetModal
          show={showCreateModal}
          company={company}
          companyName={companyName}
          categoryOptions={asset_categories}
          categoryDropdown={categoryField.dropdownProps}
          subCategoryOptions={asset_sub_categories}
          initialCategoryId={createModalCategoryId}
          initialSubCategoryId={createModalSubCategoryId}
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

export default AssetPage

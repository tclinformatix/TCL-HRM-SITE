'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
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

import { assetSubCategoryApi } from './utils/assetSubCategoryApi'
import { useAssetSubCategoryTableConfig } from './hooks/useAssetSubCategoryTableConfig'
import AssetSubCategoryFilters from './components/AssetSubCategoryFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetSubCategoryModal from './modals/AssetSubCategoryModal'

const FEATURE_NAME = 'asset-sub-category'

const AssetSubCategoryPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [submitting, setSubmitting] = useState(false)
  const autoOpenCreateHandledRef = useRef(false)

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
  } = useModuleUtils(
    assetSubCategoryApi.getUtils,
    {
      companies: [],
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load sub-category options',
      useParamsObject: true,
    }
  )

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptionsField = useUtilsOptions(assetSubCategoryApi.getUtils, 'categories', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: 'name',
  })
  const categoryOptions = categoryOptionsField.options
  // Fallback names for the table (rows carry category_name themselves).
  const categoryMap = useMemo(() => {
    const map = {}
    categoryOptions.forEach((c) => {
      map[c.id] = c.name
    })
    return map
  }, [categoryOptions])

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
    filterKeys: ['category_id'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetSubCategoryApi.get(companyId, size, pageNum, filters.search || undefined, filters.category_id || undefined)
    return data
  }, [])

  const {
    dataList: subCategories,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchSubCategories,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch sub-categories.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchSubCategories(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchSubCategories, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Sub Category',
    basePath: '/asset-management/asset-sub-category',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetSubCategoryApi.delete,
    historyApiFn: assetSubCategoryApi.getHistory,
    modelHistoryApiFn: () => assetSubCategoryApi.getHistory(null),
    onDeleteSuccess: () => {
      fetchSubCategories(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => row?.name,
  })

  // ── Create/Edit Modal state & handlers ────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedSubCategory, setSelectedSubCategory] = useState(null)
  const [createPrefillCategoryId, setCreatePrefillCategoryId] = useState('')

  const handleOpenCreate = useCallback((categoryId = '') => {
    setModalMode('create')
    setSelectedSubCategory(null)
    setCreatePrefillCategoryId(categoryId || activeFilters.category_id || '')
    setShowCreateModal(true)
  }, [activeFilters.category_id])

  const handleOpenEdit = useCallback((subCategory) => {
    setModalMode('edit')
    setSelectedSubCategory(subCategory)
    setCreatePrefillCategoryId('')
    setShowCreateModal(true)
  }, [])

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      try {
        if (modalMode === 'create') {
          const newSubCategory = await assetSubCategoryApi.create({
            ...payload,
            company_id: company,
          })
          showToast('Asset sub-category created successfully.', 'success')
          setShowCreateModal(false)
          router.push(`/asset-management/asset-sub-category/${newSubCategory.id}?company=${company}`)
        } else {
          await assetSubCategoryApi.update(selectedSubCategory.id, payload)
          showToast('Asset sub-category updated successfully.', 'success')
          setShowCreateModal(false)
          fetchSubCategories(company, pageNo, pageSize, activeFilters)
        }
      } catch (err) {
        showToast(err.message || 'Failed to save asset sub-category.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [modalMode, company, selectedSubCategory, pageNo, pageSize, activeFilters, fetchSubCategories, router],
  )

  // ── Auto open create modal from query param ───────────────────────────────
  useEffect(() => {
    const shouldOpenCreate = searchParams.get('open_create') === '1'
    if (!shouldOpenCreate || autoOpenCreateHandledRef.current) return
    if (!can.create || permissionsLoading || initLoading) return

    const categoryId = searchParams.get('category_id') || ''
    handleOpenCreate(categoryId)
    autoOpenCreateHandledRef.current = true

    const params = new URLSearchParams(searchParams.toString())
    params.delete('open_create')
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [can.create, initLoading, pathname, permissionsLoading, router, searchParams, handleOpenCreate])

  const canResetFilter = useMemo(
    () => Boolean(activeFilters.category_id || activeFilters.search),
    [activeFilters],
  )

  const { columns, actions } = useAssetSubCategoryTableConfig({
    categoryMap,
    company,
    router,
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
        title="Asset Sub Categories"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Sub Categories" />

        <Row>
          <Col xl={12}>
            <AssetSubCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              categoryOptions={categoryOptions}
              categoryDropdown={categoryOptionsField.dropdownProps}
              category={activeFilters.category_id || ''}
              onCategoryChange={(val) => handleFilterChange('category_id', val)}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateSubCategory={() => handleOpenCreate()}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="Asset Sub Categories"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={subCategories}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Category name, name, Sub Category code, Description…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Sub Categories Found."
              selectCompanyText="Select A Company To Load Asset Sub Categories."
              // emptyAction={
              //   can.create
              //     ? {
              //         label: 'Create Asset Sub Category',
              //         icon: 'solar:add-circle-broken',
              //         variant: 'primary',
              //         onClick: () => handleOpenCreate(),
              //       }
              //     : null
              // }
            />
          </Col>
        </Row>

        <AssetSubCategoryModal
          show={showCreateModal}
          mode={modalMode}
          item={selectedSubCategory}
          categories={categoryOptions}
          categoryDropdown={categoryOptionsField.dropdownProps}
          initialCategoryId={createPrefillCategoryId}
          onHide={() => {
            setShowCreateModal(false)
            setSelectedSubCategory(null)
          }}
          onSave={handleSave}
          submitting={submitting}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetSubCategoryPage

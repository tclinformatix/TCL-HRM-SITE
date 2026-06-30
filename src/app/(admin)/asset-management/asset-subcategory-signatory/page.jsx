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

import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetSubCategorySignatoryApi } from './utils/assetSubCategorySignatoryApi'
import { useAssetSubCategorySignatoryTableConfig } from './hooks/useAssetSubCategorySignatoryTableConfig'
import AssetSubCategorySignatoryFilters from './components/AssetSubCategorySignatoryFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetSubCategorySignatoryModal from './modals/AssetSubCategorySignatoryModal'
import { getCreatedRecordId, getItemId, getRecordId } from '@/utils/data'

const FEATURE_NAME = 'asset-subcategory-signatory'

const getExcludedEmployeeIdsFromLayers = (layers) => {
  const excluded = new Set()
  layers.forEach((layer) => {
    const signatories = layer?.signatories || []
    if (Array.isArray(signatories)) {
      signatories.forEach((signatory) => {
        const empId = signatory?.employee_id
        if (empId) {
          excluded.add(String(empId))
        }
      })
    }
  })
  return excluded
}

const AssetSubCategorySignatoryPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'delete', 'audit-view-model'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyId) => {
    if (!companyId) {
      const data = await assetSubCategorySignatoryApi.getUtils()
      return {
        companies: data.companies || [],
      }
    }
    const categoriesData = await assetCategoryApi.get(companyId, 200, 1)
    return {
      categories: categoriesData.results || [],
    }
  }, [])

  const {
    initLoading,
    companies = [],
    categories = [],
  } = useModuleUtils(
    fetchUtils,
    {
      companies: [],
      categories: { default: [], deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load options',
    }
  )

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categories, 'id', 'name')

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['category_id', 'sub_category_id'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  // Intercept category change to clear sub category from URL
  const handleCategoryFilterChange = useCallback(
    (value) => {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
    },
    [patchUrl]
  )

  // ── Dynamic Sub Categories Dropdown Loader ────────────────────────────────
  const [subCategories, setSubCategories] = useState([])

  const loadSubCategories = useCallback(async (companyId, categoryId) => {
    if (!companyId || !categoryId) {
      setSubCategories([])
      return
    }
    try {
      const data = await assetSubCategorySignatoryApi.getUtils(companyId, categoryId)
      setSubCategories(data.sub_categories || [])
    } catch (err) {
      setSubCategories([])
      showToast(err.message || 'Failed to load sub categories.', 'danger')
    }
  }, [])

  useEffect(() => {
    if (company && activeFilters.category_id) {
      loadSubCategories(company, activeFilters.category_id)
    } else {
      setSubCategories([])
    }
  }, [company, activeFilters.category_id, loadSubCategories])

  const subCategoryOptions = useOpt(subCategories, (item) => getItemId(item), 'name')

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetSubCategorySignatoryApi.getList({
      companyId,
      categoryId: filters.category_id,
      subCategoryId: filters.sub_category_id,
      pageSize: size,
      page: pageNum,
    })
    return data
  }, [])

  const {
    dataList: layers,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchLayers,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch signatory layers.',
  })

  // Fetch list when parameters change (only if all filters are selected)
  useEffect(() => {
    if (company && activeFilters.category_id && activeFilters.sub_category_id && !initLoading) {
      fetchLayers(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchLayers, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Sub Category Signatory',
    basePath: '/asset-management/asset-subcategory-signatory',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    deleteApiFn: assetSubCategorySignatoryApi.delete,
    historyApiFn: assetSubCategorySignatoryApi.getHistory,
    modelHistoryApiFn: () => assetSubCategorySignatoryApi.getModelHistory(),
    onDeleteSuccess: () => {
      fetchLayers(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => row?.name,
  })

  // Overriding recordActions.handleView to pass all filters in the URL params
  const handleView = useCallback((row) => {
    const id = getRecordId(row)
    if (!id) return
    const params = searchParams.toString()
    router.push(
      params ? `/asset-management/asset-subcategory-signatory/${id}?${params}` : `/asset-management/asset-subcategory-signatory/${id}`
    )
  }, [searchParams, router])

  // ── Create Modal state & handlers ─────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)

  const handleSaveCreate = useCallback(
    async (payload) => {
      setCreating(true)
      try {
        const created = await assetSubCategorySignatoryApi.create(payload)
        const createdId = getCreatedRecordId(created)
        setShowCreateModal(false)

        if (createdId) {
          const params = searchParams.toString()
          router.push(
            params
              ? `/asset-management/asset-subcategory-signatory/${createdId}?${params}`
              : `/asset-management/asset-subcategory-signatory/${createdId}`
          )
          return
        }

        fetchLayers(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to create signatory layer.', 'danger')
      } finally {
        setCreating(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchLayers, router, searchParams],
  )

  const selectedCompanyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name, [companies, company])
  const selectedCategoryName = useMemo(() => categories.find((item) => String(item.id) === String(activeFilters.category_id))?.name, [categories, activeFilters.category_id])
  const selectedSubCategoryName = useMemo(
    () => subCategories.find((item) => String(getItemId(item)) === String(activeFilters.sub_category_id))?.name,
    [subCategories, activeFilters.sub_category_id],
  )

  const excludedEmployeeIds = useMemo(() => getExcludedEmployeeIdsFromLayers(layers), [layers])

  // Table Columns & Actions
  const { columns, actions } = useAssetSubCategorySignatoryTableConfig({
    can,
    onView: handleView,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.modelHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Asset Management"
        title="Asset Sub Category Signatories"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Sub Category Signatories" />

        <Row>
          <Col xl={12}>
            <AssetSubCategorySignatoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              categoryOptions={categoryOptions}
              category={activeFilters.category_id || ''}
              onCategoryChange={handleCategoryFilterChange}
              subCategoryOptions={subCategoryOptions}
              subCategory={activeFilters.sub_category_id || ''}
              onSubCategoryChange={(val) => handleFilterChange('sub_category_id', val)}
              canCreate={can.create}
              onOpenCreate={() => setShowCreateModal(true)}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="Asset Sub Category Signatories"
              titleIcon="solar:clipboard-list-broken"
              titleBadge={pagination.totalRecords}
              company={company}
              data={layers}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText={
                !company || !activeFilters.category_id || !activeFilters.sub_category_id
                  ? 'Select company, category, and sub category to load approval layers.'
                  : 'No approval layers found for this sub-category.'
              }
            />
          </Col>
        </Row>

        <AssetSubCategorySignatoryModal
          show={showCreateModal}
          onHide={() => {
            setShowCreateModal(false)
          }}
          onSave={handleSaveCreate}
          submitting={creating}
          companyId={company}
          companyName={selectedCompanyName}
          categoryId={activeFilters.category_id}
          categoryName={selectedCategoryName}
          subCategoryId={activeFilters.sub_category_id}
          subCategoryName={selectedSubCategoryName}
          excludedEmployeeIds={excludedEmployeeIds}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetSubCategorySignatoryPage

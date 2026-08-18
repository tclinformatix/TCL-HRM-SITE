'use client'

import { useCallback, useEffect, useState } from 'react'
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
import { showToast } from '@/utils/toast'

import { assetReturnRequestApi } from './utils/assetReturnRequestApi'
import MyAssetReturnRequestFilters from './components/MyAssetReturnRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useMyAssetReturnRequestTableConfig } from './hooks/useMyAssetReturnRequestTableConfig'
import AssetReturnRequestModal from './modals/AssetReturnRequestModal'

const FEATURE_NAME = 'my-asset-return-requests'

const MyAssetReturnRequestsPage = () => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view-model'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyId) => {
    const response = await assetReturnRequestApi.getUtils(companyId || null)
    return response
  }, [])

  const {
    initLoading,
    companies = [],
    categories = [],
    status: assetStatus = {},
  } = useModuleUtils(
    fetchUtils,
    {
      companies: [],
      categories: { default: [], deps: [company] },
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load options',
    }
  )

  const statusFilterOptions = useOpt(assetStatus)

  // ── Dynamic Sub Categories & Assignments Loader ───────────────────────────
  const [subCategories, setSubCategories] = useState([])
  const [assignments, setAssignments] = useState([])

  const loadSubCategories = useCallback(async (companyId, catId) => {
    if (!companyId || !catId) {
      setSubCategories([])
      return
    }
    try {
      const utils = await assetReturnRequestApi.getUtils(companyId, catId)
      setSubCategories(utils?.sub_categories || [])
    } catch (err) {
      setSubCategories([])
    }
  }, [])

  const loadAssignments = useCallback(async (companyId, catId, subCatId) => {
    if (!companyId || !catId || !subCatId) {
      setAssignments([])
      return
    }
    try {
      const utils = await assetReturnRequestApi.getUtils(companyId, catId, subCatId)
      setAssignments(utils?.assignments || [])
    } catch (err) {
      setAssignments([])
    }
  }, [])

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
    filterKeys: ['status', 'category_id', 'sub_category_id', 'assignment_id'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  useEffect(() => {
    if (company && activeFilters.category_id) {
      loadSubCategories(company, activeFilters.category_id)
    } else {
      setSubCategories([])
    }
  }, [company, activeFilters.category_id, loadSubCategories])

  useEffect(() => {
    if (company && activeFilters.category_id && activeFilters.sub_category_id) {
      loadAssignments(company, activeFilters.category_id, activeFilters.sub_category_id)
    } else {
      setAssignments([])
    }
  }, [company, activeFilters.category_id, activeFilters.sub_category_id, loadAssignments])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categories, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategories, 'id', 'name')
  const filterAssignmentOptions = useOpt(assignments, 'pk', (item) => `${item.asset_name} (${item.asset_code})`)

  const handleCategoryFilterChange = useCallback(
    (value) => {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id', 'assignment_id'])
    },
    [patchUrl]
  )

  const handleSubCategoryFilterChange = useCallback(
    (value) => {
      patchUrl({ sub_category_id: value, page: '1' }, ['assignment_id'])
    },
    [patchUrl]
  )

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetReturnRequestApi.list(companyId, size, pageNum, filters)
    return data
  }, [])

  const {
    dataList: requests,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchRequests,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch asset return requests.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchRequests(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRequests, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Return Request',
    basePath: '/asset-management/my-asset-return-requests',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetReturnRequestApi.delete,
    historyApiFn: assetReturnRequestApi.getHistory,
    modelHistoryApiFn: () => assetReturnRequestApi.getModelHistory(),
    onDeleteSuccess: () => {
      fetchRequests(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => `Asset return request #${row?.pk}`,
  })

  // ── Create Modal state & handlers ─────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleSave = useCallback(
    async (data) => {
      setSubmitting(true)
      try {
        const response = await assetReturnRequestApi.create(data)
        showToast('Asset return request created successfully.', 'success')
        setShowCreateModal(false)
        const pk = response?.pk || response?.id
        if (pk) {
          router.push(`/asset-management/my-asset-return-requests/${pk}?company=${company}`)
        } else {
          fetchRequests(company, pageNo, pageSize, activeFilters)
        }
      } catch (err) {
        showToast(err.message || 'Failed to create asset return request.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchRequests, router],
  )

  const { columns, actions } = useMyAssetReturnRequestTableConfig({
    onView: recordActions.handleView,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: (row) => {
      recordActions.setSelectedRecord({
        ...row,
        id: row.pk,
      })
      recordActions.recordHistoryModal.show()
    },
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Asset Management"
        title="My Asset Return Requests"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="My Asset Return Requests" />

        <Row>
          <Col xl={12}>
            <MyAssetReturnRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              assignmentOptions={filterAssignmentOptions}
              filters={{
                status: activeFilters.status || '',
                category_id: activeFilters.category_id || '',
                sub_category_id: activeFilters.sub_category_id || '',
                assignment_id: activeFilters.assignment_id || '',
              }}
              onFilterChange={(key, value) => {
                if (key === 'category_id') {
                  handleCategoryFilterChange(value)
                } else if (key === 'sub_category_id') {
                  handleSubCategoryFilterChange(value)
                } else {
                  handleFilterChange(key, value)
                }
              }}
              onResetFilter={handleResetFilter}
              canResetFilter={Object.keys(activeFilters).length > 0}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateRequest={() => setShowCreateModal(true)}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="My Asset Return Requests"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={requests}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by asset name, asset code, category name, sub category name, status…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
            />
          </Col>
        </Row>

        <AssetReturnRequestModal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          onSave={handleSave}
          company={company}
          categoryOptions={filterCategoryOptions}
          submitting={submitting}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MyAssetReturnRequestsPage

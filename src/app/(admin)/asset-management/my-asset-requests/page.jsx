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

import { assetRequestApi } from './utils/assetRequestApi'
import MyAssetRequestFilters from './components/MyAssetRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useMyAssetRequestTableConfig } from './hooks/useMyAssetRequestTableConfig'
import AssetRequestModal from './modals/AssetRequestModal'

const FEATURE_NAME = 'my-asset-requests'

const MyAssetRequestsPage = () => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'submit', 'audit-view-model'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyId) => {
    const response = await assetRequestApi.getUtils(companyId || null)
    return response
  }, [])

  const {
    initLoading,
    companies = [],
    categories = [],
    projects = [],
    asset_status = {},
    request_type = {},
  } = useModuleUtils(
    fetchUtils,
    {
      companies: [],
      categories: { default: [], deps: [company] },
      projects: { default: [], deps: [company] },
      asset_status: {},
      request_type: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load options',
    }
  )

  const statusFilterOptions = useOpt(asset_status)

  // ── Dynamic Sub Categories Dropdown Loader ────────────────────────────────
  const [subCategories, setSubCategories] = useState([])

  const loadSubCategories = useCallback(async (companyId, catId) => {
    if (!companyId || !catId) {
      setSubCategories([])
      return
    }
    try {
      const utils = await assetRequestApi.getUtils(companyId, catId)
      setSubCategories(utils?.sub_categories || [])
    } catch (err) {
      setSubCategories([])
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
    filterKeys: ['status', 'category_id', 'sub_category_id', 'request_type', 'project_id'],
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

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categories, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategories, 'id', 'sub_category_name')
  const filterProjectOptions = useOpt(projects, 'project_code', 'project_name')
  const requestTypeOptions = useOpt(request_type)

  const handleCategoryFilterChange = useCallback(
    (value) => {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
    },
    [patchUrl]
  )

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetRequestApi.list(companyId, size, pageNum, filters)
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
    errorMessage: 'Failed to fetch asset requests.',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchRequests(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRequests, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Request',
    basePath: '/asset-management/my-asset-requests',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetRequestApi.delete,
    historyApiFn: assetRequestApi.getHistory,
    modelHistoryApiFn: () => assetRequestApi.getModelHistory(),
    onDeleteSuccess: () => {
      fetchRequests(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => `Asset request #${row?.id}`,
  })

  // ── Create Modal state & handlers ─────────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleSave = useCallback(
    async (data) => {
      setSubmitting(true)
      try {
        const response = await assetRequestApi.create(data)
        showToast('Asset request created successfully.', 'success')
        setShowCreateModal(false)
        if (response && response.id) {
          router.push(`/asset-management/my-asset-requests/${response.id}?company=${company}`)
        } else {
          fetchRequests(company, pageNo, pageSize, activeFilters)
        }
      } catch (err) {
        showToast(err.message || 'Failed to create asset request.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [company, pageNo, pageSize, activeFilters, fetchRequests, router],
  )

  const { columns, actions } = useMyAssetRequestTableConfig({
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
        title="My Asset Requests"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="My Asset Requests" />

        <Row>
          <Col xl={12}>
            <MyAssetRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              projectOptions={filterProjectOptions}
              requestTypeOptions={requestTypeOptions}
              filters={{
                status: activeFilters.status || '',
                category_id: activeFilters.category_id || '',
                sub_category_id: activeFilters.sub_category_id || '',
                request_type: activeFilters.request_type || '',
                project_id: activeFilters.project_id || '',
              }}
              onFilterChange={(key, value) => {
                if (key === 'category_id') {
                  handleCategoryFilterChange(value)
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
              title="My Asset Requests"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={requests}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by request type, project code, subcategory name, category name, status, duration type..."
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

        <AssetRequestModal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          onSave={handleSave}
          company={company}
          categoryOptions={filterCategoryOptions}
          projectOptions={filterProjectOptions}
          submitting={submitting}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MyAssetRequestsPage

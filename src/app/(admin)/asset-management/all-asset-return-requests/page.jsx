'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'

import { assetReturnRequestApi } from './utils/assetReturnRequestApi'
import AssetReturnRequestFilters from './components/AssetReturnRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useAssetReturnRequestTableConfig } from './hooks/useAssetReturnRequestTableConfig'

const FEATURE_NAME = 'asset-return-request'

const AllAssetReturnRequestsPage = () => {
  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')
  const categoryId = searchParams => searchParams.get('category_id') || ''
  const searchParams = useMemo(() => new URLSearchParams(typeof window !== 'undefined' ? window.location.search : ''), [])
  const catIdFromUrl = searchParams.get('category_id') || ''


  const {
    initLoading,
    companies = [],
    status: rawStatuses = {},
  } = useModuleUtils(
    assetReturnRequestApi.getUtils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load asset return request options',
      useParamsObject: true,
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusFilterOptions = useMemo(() => {
    return Object.entries(rawStatuses || {}).map(([id, name]) => ({ value: id, label: name }))
  }, [rawStatuses])
  // Paginated, server-searchable pickers (asset-return-request/utils keys)
  const categoryField = useUtilsOptions(assetReturnRequestApi.getUtils, 'categories', {
    params: { company_id: company }, enabled: !!company, labelKey: 'name',
  })
  const subCategoryField = useUtilsOptions(assetReturnRequestApi.getUtils, 'sub_categories', {
    params: { company_id: company, category_id: catIdFromUrl }, enabled: !!company && !!catIdFromUrl, labelKey: 'name',
  })
  const filterCategoryOptions = categoryField.options
  const filterSubCategoryOptions = subCategoryField.options
  // Assignments are the signed-in operator's own, filtered by category + sub-category.
  const assignmentField = useUtilsOptions(assetReturnRequestApi.getUtils, 'assignments', {
    params: { company_id: company, category_id: catIdFromUrl, sub_category_id: searchParams.get('sub_category_id') || '' },
    enabled: !!company && !!catIdFromUrl && !!searchParams.get('sub_category_id'),
    valueKey: 'pk',
labelKey: (item) => `${item.asset_name} (${item.asset_code})`,
  })
  const filterAssignmentOptions = assignmentField.options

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
    filterKeys: ['status', 'category_id', 'sub_category_id', 'assignment_id'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // Override to handle sub_category & assignment clearing when category changes
  const handleFilterChange = useCallback((key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id', 'assignment_id'])
    } else {
      baseHandleFilterChange(key, value)
    }
  }, [baseHandleFilterChange, patchUrl])

  // 4. Fetch Paginated List
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetReturnRequestApi.getAllRequests({
      company_id: companyId,
      page: pageNum,
      page_size: size,
      ...filters,
    })
    // Map pk to id for compatibility with standard row actions
    if (data && Array.isArray(data.results)) {
      data.results = data.results.map((row) => ({
        ...row,
        id: row.pk,
      }))
    }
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

  useEffect(() => {
    if (company && !initLoading) {
      fetchRequests(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRequests, initLoading])

  // Modals & Record Actions Setup
  const recordActions = useRecordActions({
    modelName: 'Asset Return Request',
    basePath: '/asset-management/all-asset-return-requests',
    selectedCompany: company,
    urlCompanyKey: 'company',
    historyApiFn: assetReturnRequestApi.getRequestHistory,
    modelHistoryApiFn: assetReturnRequestApi.getRequestModelHistory,
    recordLabel: (row) => `Asset Return Request #${row?.pk}`,
  })

  const { columns, actions } = useAssetReturnRequestTableConfig({
    onView: recordActions.handleView,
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
        title="All Asset Return Requests"
      >
        <PageTitle title="All Asset Return Requests" />

        <Row>
          <Col xl={12}>
            <AssetReturnRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              categoryDropdown={categoryField.dropdownProps}
              subCategoryOptions={filterSubCategoryOptions}
              subCategoryDropdown={subCategoryField.dropdownProps}
              assignmentOptions={filterAssignmentOptions}
              assignmentDropdown={assignmentField.dropdownProps}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="All Asset Return Requests"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={requests}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Return Requests Found."
              selectCompanyText="Select A Company To Load Asset Return Requests."
            />
          </Col>
        </Row>

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AllAssetReturnRequestsPage

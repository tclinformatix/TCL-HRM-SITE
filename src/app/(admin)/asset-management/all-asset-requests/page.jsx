'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import useTimedState from '@/hooks/useTimedState'
import { showToast } from '@/utils/toast'

import { allAssetRequestApi } from './utils/allAssetRequestApi'
import AllAssetRequestFilters from './components/AllAssetRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useAllAssetRequestTableConfig } from './hooks/useAllAssetRequestTableConfig'
import AssetAssignModal from './modals/AssetAssignModal'

const FEATURE_NAME = 'all-asset-requests'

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

const AllAssetRequestsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'assign', 'audit-view-model'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')
  const categoryId = searchParams.get('category_id') || ''


  const {
    initLoading,
    companies = [],
    status = {},
  } = useModuleUtils(
    allAssetRequestApi.getUtils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load asset request options',
      useParamsObject: true,
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusFilterOptions = useMemo(
    () => toStatusOptionsFromUtils({ status }),
    [status],
  )
  // Paginated, server-searchable pickers (asset-request/utils keys)
  const categoryField = useUtilsOptions(allAssetRequestApi.getUtils, 'categories', {
    params: { company_id: company }, enabled: !!company, labelKey: 'name',
  })
  const subCategoryField = useUtilsOptions(allAssetRequestApi.getUtils, 'sub_categories', {
    params: { company_id: company, category_id: categoryId },
enabled: !!company && !!categoryId,
    labelKey: 'sub_category_name',
  })
  const projectField = useUtilsOptions(allAssetRequestApi.getUtils, 'projects', {
    params: { company_id: company },
enabled: !!company,
    valueKey: 'project_code',
labelKey: 'project_name',
searchParam: 'project_search',
  })
  const employeeField = useUtilsOptions(allAssetRequestApi.getUtils, 'employees', {
    params: { company_id: company },
enabled: !!company,
valueKey: 'employee_id',
    labelKey: (emp) => `${emp.employee_full_name} (${emp.employee_id})`,
searchParam: 'employee_search',
  })
  const filterCategoryOptions = categoryField.options
  const filterSubCategoryOptions = subCategoryField.options
  const filterProjectOptions = projectField.options
  const filterEmployeeOptions = employeeField.options
  const requestTypeOptions = [
    { value: 'PERSONAL', label: 'Personal' },
    { value: 'PROJECT', label: 'Project' },
  ]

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
    filterKeys: ['status', 'category_id', 'sub_category_id', 'request_type', 'project_code', 'employee_id'],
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

  // 4. Fetch Paginated List
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    return allAssetRequestApi.list(companyId, size, pageNum, filters)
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

  useEffect(() => {
    if (company && !initLoading) {
      fetchRequests(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRequests, initLoading])

  // Modals & Record Actions Setup
  const recordActions = useRecordActions({
    modelName: 'Asset Request',
    basePath: '/asset-management/all-asset-requests',
    selectedCompany: company,
    urlCompanyKey: 'company',
    historyApiFn: allAssetRequestApi.getHistory,
    modelHistoryApiFn: allAssetRequestApi.getModelHistory,
    recordLabel: (row) => `Asset Request #${row?.id}`,
  })

  // Assign modal state & actions
  // Assign modal pickers: available assets + locations, loaded once the modal opens.
  const [assignOpen, setAssignOpen] = useState(false)
  const assignAssetField = useUtilsOptions(allAssetRequestApi.getUtils, 'assets', {
    params: { company_id: company },
enabled: assignOpen && !!company,
    valueKey: 'asset_pk',
labelKey: (item) => `${item.asset_name} (${item.asset_code || 'N/A'})`,
  })
  const assignLocationField = useUtilsOptions(allAssetRequestApi.getUtils, 'locations', {
    params: { company_id: company }, enabled: assignOpen && !!company, labelKey: 'location_name',
  })
  const assetOptions = assignAssetField.options
  const locationOptions = assignLocationField.options
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useTimedState('')
  const assignModal = useModal()

  const handleAssignOpen = useCallback(async (row) => {
    recordActions.setSelectedRecord(row)
    assignModal.show()
    setAssignError('')

    // Load assets and locations for the selected request's category
    try {
      setAssignOpen(true)
    } catch (err) {
      showToast('Failed to load assignment options.', 'danger')
    }
  }, [company, assignModal, recordActions])

  const handleAssign = async (data) => {
    const selectedRecord = recordActions.selectedRecord
    if (!selectedRecord?.id) return
    setAssigning(true)
    setAssignError('')
    try {
      await allAssetRequestApi.assign(selectedRecord.id, data)
      showToast('Asset assigned successfully.', 'success')
      assignModal.hide()
      recordActions.setSelectedRecord(null)
      fetchRequests(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      setAssignError(err.message || 'Failed to assign asset.')
    } finally {
      setAssigning(false)
    }
  }

  const { columns, actions } = useAllAssetRequestTableConfig({
    onAssign: handleAssignOpen,
    onView: recordActions.handleView,
    onHistory: (row) => {
      recordActions.setSelectedRecord(row)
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
        title="All Asset Requests"
      >
        <PageTitle title="All Asset Requests" />

        <Row>
          <Col xl={12}>
            <AllAssetRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              categoryDropdown={categoryField.dropdownProps}
              subCategoryOptions={filterSubCategoryOptions}
              subCategoryDropdown={subCategoryField.dropdownProps}
              projectOptions={filterProjectOptions}
              projectDropdown={projectField.dropdownProps}
              employeeOptions={filterEmployeeOptions}
              employeeDropdown={employeeField.dropdownProps}
              requestTypeOptions={requestTypeOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={false}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="All Asset Requests"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={requests}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by status, category, sub category, asset code, asset name, location name, project code, custodian name…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Requests Found."
              selectCompanyText="Select A Company To Load Asset Requests."
            />
          </Col>
        </Row>

        <AssetAssignModal
          show={assignModal.open}
          onHide={() => {
            assignModal.hide()
            recordActions.setSelectedRecord(null)
          }}
          onAssign={handleAssign}
          company={company}
          assetOptions={assetOptions}
          assetDropdown={assignAssetField.dropdownProps}
          locationOptions={locationOptions}
          locationDropdown={assignLocationField.dropdownProps}
          submitting={assigning}
          error={assignError}
          requiredDate={recordActions.selectedRecord?.required_date}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AllAssetRequestsPage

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
import useTimedState from '@/hooks/useTimedState'
import { showToast } from '@/utils/toast'

import { assetAssignmentApi } from './utils/assetAssignmentApi'
import AssetAssignmentFilters from './components/AssetAssignmentFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import AssetAssignmentCreateModal from './modals/AssetAssignmentCreateModal'
import { useAssetAssignmentTableConfig } from './hooks/useAssetAssignmentTableConfig'

const FEATURE_NAME = 'asset-assignment'

const AssetAssignmentPage = () => {
  const router = useRouter()
  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const {
    initLoading,
    companies = [],
    status: rawStatuses = {},
  } = useModuleUtils(
    assetAssignmentApi.getUtils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load assignment options',
      useParamsObject: true,
    }
  )

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useMemo(() => {
    return Object.entries(rawStatuses || {}).map(([value, label]) => ({ value, label }))
  }, [rawStatuses])
  // Paginated, server-searchable pickers (asset-assignment/utils keys)
  const assetField = useUtilsOptions(assetAssignmentApi.getUtils, 'assets', {
    params: { company_id: company },
enabled: !!company,
    valueKey: 'asset_pk',
labelKey: (item) => `${item.asset_name} (${item.asset_code})`,
  })
  const operatorField = useUtilsOptions(assetAssignmentApi.getUtils, 'employees', {
    params: { company_id: company },
enabled: !!company,
valueKey: 'employee_id',
    labelKey: (emp) => (emp.employee_id ? `${emp.employee_full_name} (${emp.employee_id})` : emp.employee_full_name),
    searchParam: 'employee_search',
  })
  const locationField = useUtilsOptions(assetAssignmentApi.getUtils, 'locations', {
    params: { company_id: company }, enabled: !!company, labelKey: 'location_name',
  })
  const projectField = useUtilsOptions(assetAssignmentApi.getUtils, 'projects', {
    params: { company_id: company },
enabled: !!company,
valueKey: 'project_code',
    labelKey: (project) => `${project.project_name} (${project.project_code})`,
searchParam: 'project_search',
  })
  const assetOptions = assetField.options
  const operatorOptions = operatorField.options
  const locationOptions = locationField.options
  const projectOptions = projectField.options

  // 3. Filters setup
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: [
      'status',
      'asset_id',
      'location_id',
      'project_code',
      'operator_employee_id',
      'assigned_from',
      'assigned_to',
    ],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // 4. Fetch Paginated List
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetAssignmentApi.getList({
      companyId,
      pageSize: size,
      page: pageNum,
      filters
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
    dataList: assignments,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchAssignments,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch asset assignments.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchAssignments(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchAssignments, initLoading])

  // Modals & Record Actions Setup
  const recordActions = useRecordActions({
    modelName: 'Asset Assignment',
    basePath: '/asset-management/asset-assignment',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetAssignmentApi.remove,
    historyApiFn: assetAssignmentApi.getHistory,
    modelHistoryApiFn: assetAssignmentApi.getModelHistory,
    onDeleteSuccess: () => fetchAssignments(company, pageNo, pageSize, activeFilters),
    recordLabel: (row) => row?.asset_name,
    successMessage: 'Asset assignment removed successfully.',
    errorMessage: 'Failed to remove asset assignment.',
  })

  // Creation modal state & action
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createSubmitting, setCreateSubmitting] = useState(false)
  const [createError, setCreateError] = useTimedState('')

  const handleCreateAssignment = useCallback(
    async (payload) => {
      setCreateSubmitting(true)
      setCreateError('')
      try {
        await assetAssignmentApi.create(payload)
        setShowCreateModal(false)
        showToast('Asset assignment created successfully.', 'success')
        await fetchAssignments(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        setCreateError(err.message || 'Failed to create asset assignment.')
      } finally {
        setCreateSubmitting(false)
      }
    },
    [activeFilters, company, fetchAssignments, pageSize, pageNo],
  )

  const { columns, actions } = useAssetAssignmentTableConfig({
    company,
    removeModal: recordActions.deleteConfirmModal,
    recordHistoryModal: recordActions.recordHistoryModal,
    setSelected: recordActions.setSelectedRecord,
    setRemoveError: () => {},
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Asset Management"
        title="Asset Assignments"
      >
        <PageTitle title="Asset Assignments" />

        <Row>
          <Col xl={12}>
            <AssetAssignmentFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              status={activeFilters.status || ''}
              onStatusChange={(v) => handleFilterChange('status', v)}
              assetOptions={assetOptions}
              assetDropdown={assetField.dropdownProps}
              asset={activeFilters.asset_id || ''}
              onAssetChange={(v) => handleFilterChange('asset_id', v)}
              operatorOptions={operatorOptions}
              operatorDropdown={operatorField.dropdownProps}
              operator={activeFilters.operator_employee_id || ''}
              onOperatorChange={(v) => handleFilterChange('operator_employee_id', v)}
              locationOptions={locationOptions}
              locationDropdown={locationField.dropdownProps}
              location={activeFilters.location_id || ''}
              onLocationChange={(v) => handleFilterChange('location_id', v)}
              projectOptions={projectOptions}
              projectDropdown={projectField.dropdownProps}
              project={activeFilters.project_code || ''}
              onProjectChange={(v) => handleFilterChange('project_code', v)}
              assignedFrom={activeFilters.assigned_from || ''}
              assignedTo={activeFilters.assigned_to || ''}
              onAssignedFromChange={(v) => handleFilterChange('assigned_from', v)}
              onAssignedToChange={(v) => handleFilterChange('assigned_to', v)}
              onResetFilter={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateAssignment={() => setShowCreateModal(true)}
              onOpenHistory={recordActions.modelHistoryModal.show}
              disabled={showCreateModal}
            />

            <SmartTableSection
              title="Asset Assignments"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={assignments}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by requester id, requester name, asset code, asset name, location name, project code, project code, operator id, operator name…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={(row) => router.push(`/asset-management/asset-assignment/${row.pk}?company=${company}`)}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Assignments Found."
              selectCompanyText="Select A Company To Load Asset Assignments."
              emptyAction={
                can.create
                  ? {
                      label: 'Create Assignment',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => setShowCreateModal(true),
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetAssignmentCreateModal
          show={showCreateModal}
          onHide={() => {
            setShowCreateModal(false)
            setCreateError('')
          }}
          onSave={handleCreateAssignment}
          submitting={createSubmitting}
          error={createError}
          companyName={companyOptions.find((item) => String(item.value) === String(company))?.label || ''}
          assetOptions={assetOptions}
          assetDropdown={assetField.dropdownProps}
          operatorOptions={operatorOptions}
          operatorDropdown={operatorField.dropdownProps}
          locationOptions={locationOptions}
          locationDropdown={locationField.dropdownProps}
          projectOptions={projectOptions}
          projectDropdown={projectField.dropdownProps}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetAssignmentPage

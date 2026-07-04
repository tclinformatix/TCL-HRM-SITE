'use client'

import { useCallback, useEffect } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import CreateCRModal from './CreateCRModal'

import { scopeApi } from '../../../utils/scopeApi'
import ChangeRequestFilters from '../../change-request/components/ChangeRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useChangeRequestTableConfig } from '../../change-request/hooks/useChangeRequestTableConfig'

const PAGE_SIZE = 10

export default function ChangeRequestsPanel({
  projectCode,
  companyId,
  changeTypeOptions = [],
  statusOptions = [],
}) {
  const router = useRouter()

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading, can } = useModulePermissions('project-change-request')

  // 2. Fetch Paginated List
  const {
    dataList: crs,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchCRs,
  } = useFetchList(
    (unusedCompanyId, size, pageNum, activeFilters) => {
      return scopeApi.listCRs(projectCode, {
        page: pageNum,
        page_size: size,
        status: activeFilters.status,
        search: activeFilters.search,
      })
    },
    {
      errorMessage: 'Failed to fetch change requests.',
    }
  )

  // 3. Sync Filters and Pagination with URL
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleClearFilters: handleResetFilter,
    handleFilterChange,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    filterKeys: ['status'],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 4. Fetch list when parameters change
  useEffect(() => {
    if (projectCode && !permissionsLoading) {
      fetchCRs(companyId, pageNo, pageSize, activeFilters)
    }
  }, [projectCode, companyId, pageNo, pageSize, activeFilters, fetchCRs, permissionsLoading])

  // 5. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Change Request',
    basePath: `/planning-forecasting/projects/${projectCode}/change-request`,
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    historyApiFn: scopeApi.crHistory,
    modelHistoryApiFn: scopeApi.crModelHistory,
    recordLabel: (r) => r.cr_number || r.title || r.id,
  })

  const createModal = useModal()

  // Custom row view handler
  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/change-request/${row.id}?company_id=${companyId}`)
    },
    [router, projectCode, companyId]
  )

  // Table Columns and Actions Configuration Hook
  const { columns, actions, searchPlaceholder } = useChangeRequestTableConfig({
    can,
    onView: handleView,
    onHistory: recordActions.recordHistoryModal.show,
  })

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner size="sm" animation="border" className="me-2" />
        Loading change request permissions…
      </div>
    )
  }

  if (!can.view) {
    return <div className="p-4 text-center text-muted border rounded bg-light">Access Denied to Change Requests</div>
  }

  return (
    <>
      <Row>
        <Col xl={12}>
          <ChangeRequestFilters
            filters={activeFilters}
            activeFilterCount={activeFilterCount}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={recordActions.modelHistoryModal.show}
            statusOptions={statusOptions}
          />

          <SmartTableSection
            label="Change Requests List"
            data={crs}
            columns={columns}
            actions={actions}
            pagination={pagination}
            tableLoading={tableLoading}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={companyId || 'all'}
            onRowClick={handleView}
            emptyText="No change requests found for this project."
            selectCompanyText="Loading change requests..."
          />
        </Col>
      </Row>

      {/* Create CR Modal */}
      <CreateCRModal
        show={createModal.open}
        onHide={createModal.hide}
        projectCode={projectCode}
        changeTypeOptions={changeTypeOptions}
        onSuccess={() => fetchCRs(companyId, pageNo, pageSize, activeFilters)}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

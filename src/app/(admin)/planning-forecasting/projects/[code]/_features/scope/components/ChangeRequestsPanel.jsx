'use client'

import { useCallback } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import { SmartTableSection, useModal, useWorkspaceList } from '@/core'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import CreateCRModal from './CreateCRModal'

import { scopeApi } from '../utils/scopeApi'
import ChangeRequestFilters from '../../../change-request/components/ChangeRequestFilters'
import { useChangeRequestTableConfig } from '../../../change-request/hooks/useChangeRequestTableConfig'

const PAGE_SIZE = 10

export default function ChangeRequestsPanel({
  projectCode,
  changeTypeOptions = [],
  statusOptions = [],
}) {
  const router = useRouter()

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading, can } = useModulePermissions('planning-scope')

  const {
    rows: crs,
    pagination,
    loading: tableLoading,
    reload: reloadCRs,
    pageSize,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleClearFilters: handleResetFilter,
    handleFilterChange,
  } = useWorkspaceList({
    queryKey: ['pf-scope-crs', projectCode],
    queryFn: ({ page, pageSize: size, search, filters }) =>
      scopeApi.listCRs(projectCode, {
        page,
        page_size: size,
        status: filters.status,
        search,
      }),
    enabled: Boolean(projectCode && !permissionsLoading),
    filterKeys: ['status'],
    defaultPageSize: PAGE_SIZE,
    errorMessage: 'Failed to fetch change requests.',
  })

  // 5. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Change Request',
    basePath: `/planning-forecasting/projects/${projectCode}/change-request`,
    historyApiFn: scopeApi.crHistory,
    modelHistoryApiFn: scopeApi.crModelHistory,
    recordLabel: (r) => r.cr_number || r.title || r.id,
  })

  const createModal = useModal()

  // Custom row view handler
  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/change-request/${row.id}`)
    },
    [router, projectCode]
  )

  // Table Columns and Actions Configuration Hook
  const { columns, actions } = useChangeRequestTableConfig({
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
            title="Change Requests List"
            data={crs}
            columns={columns}
            actions={actions}
            can={can}
            pagination={pagination}
            tableLoading={tableLoading}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company="true"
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
        onSuccess={() => reloadCRs()}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

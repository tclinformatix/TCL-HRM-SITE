'use client'

import { useCallback } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import { SmartTableSection, useModal, useWorkspaceList } from '@/core'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { scopeApi } from '../utils/scopeApi'
import BaselineModal from './BaselineModal'

import BaselineFilters from '../../../baselines/components/BaselineFilters'
import useBaselineTableConfig from '../../../baselines/hooks/useBaselineTableConfig'

const PAGE_SIZE = 10

export default function BaselineTab({
  projectCode,
  statusOptions = [],
}) {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('planning-scope')

  const {
    rows: baselines,
    pagination,
    loading: tableLoading,
    pageSize,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleClearFilters: handleResetFilter,
    handleFilterChange,
  } = useWorkspaceList({
    queryKey: ['pf-scope-baselines', projectCode],
    queryFn: ({ page, pageSize: size, search, filters }) =>
      scopeApi.listBaselines(projectCode, {
        page,
        page_size: size,
        status: filters.status,
        search,
      }),
    enabled: Boolean(projectCode && !permissionsLoading),
    filterKeys: ['status'],
    defaultPageSize: PAGE_SIZE,
    errorMessage: 'Failed to fetch baselines.',
  })

  // 4. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Scope Baseline',
    basePath: `/planning-forecasting/projects/${projectCode}/baselines`,
    historyApiFn: scopeApi.baselineHistory,
    modelHistoryApiFn: scopeApi.baselineModelHistory,
    recordLabel: (r) => `v${r.version_no} (${r.title || 'Untitled'})`,
  })

  // Modal state
  const baselineModal = useModal()

  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/baselines/${row.id}`)
    },
    [router, projectCode]
  )

  const { columns, actions } = useBaselineTableConfig({
    onView: handleView,
    onHistory: recordActions.recordHistoryModal.show,
  })

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Scope Baselines" />
  }

  return (
    <>
      <Row>
        <Col xl={12}>
          <BaselineFilters
            filters={activeFilters}
            activeFilterCount={activeFilterCount}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={baselineModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={recordActions.modelHistoryModal.show}
            statusOptions={statusOptions}
          />

          <SmartTableSection
            title="Baselines List"
            data={baselines}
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
            emptyText="No baselines created yet."
            selectCompanyText="Loading baselines..."
          />
        </Col>
      </Row>

      {/* Baseline Create Modal */}
      <BaselineModal
        show={baselineModal.open}
        onHide={baselineModal.hide}
        projectCode={projectCode}
        onSuccess={(newBaseline) => {
          router.push(`/planning-forecasting/projects/${projectCode}/baselines/${newBaseline.id}`)
        }}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

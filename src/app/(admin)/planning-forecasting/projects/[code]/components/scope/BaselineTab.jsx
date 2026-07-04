'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Card, CardHeader, CardBody, Col, Form, Modal, Row, Spinner, Button } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { showToast } from '@/utils/toast'
import { scopeApi } from '../../../utils/scopeApi'
import useBaselineTableConfig from '../../hooks/scope/useBaselineTableConfig'

const PAGE_SIZE = 10

export default function BaselineTab({
  projectCode,
  companyId,
}) {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('project-baseline')

  const statusOptions = useMemo(
    () => [
      { value: 'draft', label: 'Draft' },
      { value: 'frozen', label: 'Frozen' },
    ],
    []
  )

  // 1. Fetch Paginated List
  const {
    dataList: baselines,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchBaselines,
  } = useFetchList(
    (unusedCompanyId, size, pageNum, activeFilters) => {
      return scopeApi.listBaselines(projectCode, {
        page: pageNum,
        page_size: size,
        status: activeFilters.status,
        search: activeFilters.search,
      })
    },
    {
      errorMessage: 'Failed to fetch baselines.',
    }
  )

  // 2. Sync Filters and Pagination with URL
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

  // 3. Fetch list when parameters change
  useEffect(() => {
    if (projectCode && !permissionsLoading) {
      fetchBaselines(companyId, pageNo, pageSize, activeFilters)
    }
  }, [projectCode, companyId, pageNo, pageSize, activeFilters, fetchBaselines, permissionsLoading])

  // 4. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Scope Baseline',
    basePath: `/planning-forecasting/projects/${projectCode}/baselines`,
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    historyApiFn: scopeApi.baselineHistory,
    modelHistoryApiFn: scopeApi.baselineModelHistory,
    recordLabel: (r) => `v${r.version_no} (${r.title || 'Untitled'})`,
  })

  // Modal state
  const baselineModal = useModal()

  const handleView = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/baselines/${row.id}?company_id=${companyId}`)
    },
    [router, projectCode, companyId]
  )

  const { columns, actions } = useBaselineTableConfig({
    onView: handleView,
    onHistory: recordActions.recordHistoryModal.show,
    can,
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
            label="Scope Baselines List"
            data={baselines}
            columns={columns}
            actions={actions}
            searchPlaceholder="Search by title..."
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={companyId || 'all'}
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
          router.push(`/planning-forecasting/projects/${projectCode}/baselines/${newBaseline.id}?company_id=${companyId}`)
        }}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </>
  )
}

// ── Baseline Filters ──
function BaselineFilters({
  filters,
  activeFilterCount,
  onFilterChange,
  onClearFilters,
  canCreate,
  onCreateClick,
  canAuditViewModel,
  onOpenHistory,
  statusOptions = [],
}) {
  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom bg-transparent">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-semibold d-flex align-items-center gap-2 text-dark fs-13">
            <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
            Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                {activeFilterCount}
              </Badge>
            )}
          </span>
        </div>
      </CardHeader>
      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex flex-column">
            <UniversalSearchableDropdown
              options={statusOptions}
              value={filters.status || ''}
              label="Status"
              placeholder="All Statuses"
              onChange={(e) => onFilterChange('status', e.target.value)}
              showIcon={false}
            />
          </Col>
        </Row>
        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={onCreateClick}
              >
                New Baseline
              </AppButton>
            )}
            <AppButton
              variant="outline-secondary"
              size="sm"
              icon="solar:restart-broken"
              onClick={onClearFilters}
            >
              Reset Filters
            </AppButton>
            {canAuditViewModel && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:history-broken"
                onClick={onOpenHistory}
              >
                Audit History
              </AppButton>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

// ── Baseline Create Modal ──
const BaselineModal = ({ show, onHide, projectCode, onSuccess }) => {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setTitle('')
    }
  }, [show])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = await scopeApi.createBaseline({ project: projectCode, title: title.trim() })
      showToast('Baseline created successfully.', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create baseline.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Scope Baseline</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSave}>
        <Modal.Body>
          <Form.Group>
            <Form.Label>
              Baseline Title <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Initial Tender Baseline"
              autoFocus
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Create
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

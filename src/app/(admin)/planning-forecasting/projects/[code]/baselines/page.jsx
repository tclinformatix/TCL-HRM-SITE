'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Col, Form, Modal, Row, Button, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { scopeApi } from '../../utils/scopeApi'
import BaselineFilters from './components/BaselineFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useBaselineTableConfig } from './hooks/useBaselineTableConfig'

const PAGE_SIZE = 20

export default function BaselinesListPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const projectCode = decodeURIComponent(params.code)

  const companyQuery = searchParams.get('company_id') || ''
  const [company, setCompany] = useState(companyQuery)

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading, can } = useModulePermissions('project-baseline')

  // 2. Fetch Lookups (Utils)
  const {
    initLoading: utilsLoading,
    baseline_status = {},
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      baseline_status: { default: {} },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
    }
  )

  const statusOptions = useOpt(baseline_status)

  // 3. Fetch Paginated List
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
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['status'],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 4. Fetch list when parameters change
  useEffect(() => {
    if (projectCode && !permissionsLoading) {
      fetchBaselines(company, pageNo, pageSize, activeFilters)
    }
  }, [projectCode, company, pageNo, pageSize, activeFilters, fetchBaselines, permissionsLoading])

  // 5. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Scope Baseline',
    basePath: `/planning-forecasting/projects/${projectCode}/baselines`,
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: scopeApi.baselineHistory,
    modelHistoryApiFn: scopeApi.baselineModelHistory,
    recordLabel: (r) => `v${r.version_no} (${r.title || 'Untitled'})`,
  })

  const createModal = useModal()

  // Table Columns and Actions Configuration Hook
  const { columns, actions } = useBaselineTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    can,
  })

  return (
    <PageAccessGuard featureName="project-baseline" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || utilsLoading}
        subName="Project Management"
        title="Scope Baselines"
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <PageTitle title={`Scope Baselines · ${projectCode}`} />
          <a
            href={`/planning-forecasting/projects/${projectCode}?tab=scope&company_id=${company}`}
            className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:alt-arrow-left-broken" /> Back to Project Scope
          </a>
        </div>

        <Row>
          <Col xl={12}>
            <BaselineFilters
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
              company={company || 'all'}
              onRowClick={recordActions.handleView}
              emptyText="No baselines created yet."
              selectCompanyText="Loading baselines..."
            />
          </Col>
        </Row>

        {/* Baseline Create Modal */}
        <BaselineModal
          show={createModal.open}
          onHide={createModal.hide}
          projectCode={projectCode}
          onSuccess={(newBaseline) => {
            router.push(`/planning-forecasting/projects/${projectCode}/baselines/${newBaseline.id}?company_id=${company}`)
          }}
        />

        {/* Global Action Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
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

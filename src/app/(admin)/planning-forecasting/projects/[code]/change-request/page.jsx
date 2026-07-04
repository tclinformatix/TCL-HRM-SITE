'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Col, Form, Modal, Row, Button } from 'react-bootstrap'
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
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

import { scopeApi } from '../../utils/scopeApi'
import ChangeRequestFilters from './components/ChangeRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useChangeRequestTableConfig } from './hooks/useChangeRequestTableConfig'

const PAGE_SIZE = 20

export default function ChangeRequestsListPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const projectCode = decodeURIComponent(params.code)

  const companyQuery = searchParams.get('company_id') || ''
  const [company, setCompany] = useState(companyQuery)

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading, can } = useModulePermissions('project-change-request')

  // 2. Fetch Lookups (Utils)
  const {
    initLoading: utilsLoading,
    scope_change_requests = {},
    scope_change_requests_statuses = {
      draft: 'Draft',
      submitted: 'Submitted',
      approved: 'Approved',
      rejected: 'Rejected',
    },
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      scope_change_requests: { default: {} },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
    }
  )

  const changeTypeOptions = useOpt(scope_change_requests)
  const statusOptions = useOpt(scope_change_requests_statuses)

  // 3. Fetch Paginated List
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

  // 4. Sync Filters and Pagination with URL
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

  // 5. Fetch list when parameters change
  useEffect(() => {
    if (projectCode && !utilsLoading) {
      fetchCRs(company, pageNo, pageSize, activeFilters)
    }
  }, [projectCode, company, pageNo, pageSize, activeFilters, fetchCRs, utilsLoading])

  // 6. Setup Record Actions
  const recordActions = useRecordActions({
    modelName: 'Change Request',
    basePath: `/planning-forecasting/projects/${projectCode}/change-request`,
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: scopeApi.crHistory,
    modelHistoryApiFn: scopeApi.crModelHistory,
    recordLabel: (r) => r.cr_number || r.title || r.id,
  })

  const createModal = useModal()

  // Table Columns and Actions Configuration Hook
  const { columns, actions, searchPlaceholder } = useChangeRequestTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName="project-change-request" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || utilsLoading}
        subName="Project Management"
        title="Change Requests"
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <PageTitle title={`Change Requests · ${projectCode}`} />
          <a
            href={`/planning-forecasting/projects/${projectCode}?tab=scope&company_id=${company}`}
            className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:alt-arrow-left-broken" /> Back to Project Scope
          </a>
        </div>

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
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company || 'all'}
              onRowClick={recordActions.handleView}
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
          onSuccess={() => fetchCRs(company, pageNo, pageSize, activeFilters)}
        />

        {/* Global Action Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

// ── Create CR Modal ──
function CreateCRModal({ show, onHide, projectCode, changeTypeOptions, onSuccess }) {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // Fetch baseline options for this project
  const [baselines, setBaselines] = useState([])
  const [loadingBaselines, setLoadingBaselines] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        title: '',
        scope_baseline: '',
        change_type: changeTypeOptions[0]?.value || 'modification',
        impact_schedule_days: '',
        impact_cost: '',
        description: '',
        justification: '',
      })

      // Load baselines
      setLoadingBaselines(true)
      scopeApi.listBaselines(projectCode)
        .then((res) => {
          const list = res?.results || []
          setBaselines(list)
          if (list.length > 0) {
            // Pre-select current frozen/active or first baseline
            const activeBl = list.find((b) => b.is_current) || list[0]
            setForm((f) => ({ ...f, scope_baseline: activeBl.id }))
          }
        })
        .catch((err) => showToast(err.message || 'Failed to load baselines.', 'danger'))
        .finally(() => setLoadingBaselines(false))
    }
  }, [show, projectCode, changeTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    if (!form.scope_baseline) return showToast('Scope baseline is required.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        project: projectCode,
        scope_baseline: form.scope_baseline,
        title: form.title.trim(),
        change_type: form.change_type,
        impact_schedule_days: form.impact_schedule_days === '' ? null : Number(form.impact_schedule_days),
        impact_cost: form.impact_cost === '' ? null : Number(form.impact_cost),
        description: form.description,
        justification: form.justification,
      }

      await scopeApi.createCR(payload)
      showToast('Change request created successfully.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create CR.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const baselineOptions = useMemo(
    () => baselines.map((b) => ({
      value: b.id,
      label: `${b.version_code || 'No Code'} (${b.status}${b.is_current ? ' - Current' : ''})`,
    })),
    [baselines]
  )

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Create Change Request</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={baselineOptions}
                value={form.scope_baseline}
                label="Scope Baseline *"
                onChange={(e) => set('scope_baseline', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
                placeholder={loadingBaselines ? 'Loading baselines...' : 'Select baseline'}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={changeTypeOptions}
                value={form.change_type}
                label="Change Type"
                onChange={(e) => set('change_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Impact (schedule days)</Form.Label>
              <Form.Control
                type="number"
                value={form.impact_schedule_days}
                onChange={(e) => set('impact_schedule_days', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Impact (cost)</Form.Label>
              <Form.Control
                type="number"
                value={form.impact_cost}
                onChange={(e) => set('impact_cost', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Justification</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.justification}
                onChange={(e) => set('justification', e.target.value)}
              />
            </Col>
          </Row>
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

'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Col, Form, Modal, Row, Button, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

import { scopeApi } from '../../../utils/scopeApi'
import ChangeRequestFilters from '../../change-request/components/ChangeRequestFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useChangeRequestTableConfig } from '../../change-request/hooks/useChangeRequestTableConfig'

const PAGE_SIZE = 10

export default function ChangeRequestsPanel({
  projectCode,
  companyId,
  changeTypeOptions = [],
}) {
  const router = useRouter()

  // 1. Fetch Module Permissions
  const { loading: permissionsLoading, can } = useModulePermissions('project-change-request')

  const statusOptions = useMemo(
    () => [
      { value: 'draft', label: 'Draft' },
      { value: 'submitted', label: 'Submitted' },
      { value: 'approved', label: 'Approved' },
      { value: 'rejected', label: 'Rejected' },
    ],
    []
  )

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
            searchPlaceholder={searchPlaceholder}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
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

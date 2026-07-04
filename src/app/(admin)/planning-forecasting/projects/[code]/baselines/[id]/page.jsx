'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { scopeApi } from '@/app/(admin)/planning-forecasting/projects/utils/scopeApi'

export default function BaselineDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const projectCode = params.code
  const id = params.id
  const companyId = searchParams.get('company_id') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('project-baseline')

  // Fetch all utility lookup mappings for scope sub-features
  const {
    initLoading: utilsLoading,
    deliverables: deliverablesLookup = {},
    scope_items: scopeItemsLookup = {},
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      deliverables: { default: {} },
      scope_items: { default: {} },
    },
    { companyId }
  )

  const deliverableTypeOptions = useOpt(deliverablesLookup)
  const inclusionOptions = useOpt(scopeItemsLookup)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [acting, setActing] = useState(false)

  // Modals state
  const baselineModal = useModal()
  const [baselineEdit, setBaselineEdit] = useState(false)
  const deliverableModal = useModal()
  const scopeItemModal = useModal()
  const [editingDeliverable, setEditingDeliverable] = useState(null)
  const [editingItem, setEditingItem] = useState(null)
  const [deliverableHistoryOpen, setDeliverableHistoryOpen] = useState(false)
  const [selectedDeliverableForHistory, setSelectedDeliverableForHistory] = useState(null)
  const [deliverableModelHistoryOpen, setDeliverableModelHistoryOpen] = useState(false)


  // Confirm dialog config
  const [confirmConfig, setConfirmConfig] = useState({
    show: false,
    action: null,
    title: '',
    message: '',
    variant: 'primary',
    icon: 'solar:info-circle-broken',
  })

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await scopeApi.getBaseline(id)
      const d = data?.data || data
      setDetail(d)
    } catch (err) {
      showToast(err.message || 'Failed to load baseline details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=scope&company_id=${companyId}`)
  }

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  const isDraft = detail?.status === 'draft'

  const triggerConfirm = (action, title, message, variant = 'primary', icon = 'solar:info-circle-broken') => {
    setConfirmConfig({
      show: true,
      action,
      title,
      message,
      variant,
      icon,
    })
  }

  const handleConfirmAction = async () => {
    const { action } = confirmConfig
    setConfirmConfig((prev) => ({ ...prev, show: false }))
    setActing(true)
    try {
      if (action === 'submit') {
        await scopeApi.submitBaseline(detail.id)
        showToast('Baseline submitted for approval.', 'success')
      } else if (action === 'freeze') {
        await scopeApi.freezeBaseline(detail.id)
        showToast('Baseline frozen successfully.', 'success')
      } else if (action === 'setCurrent') {
        await scopeApi.setCurrent(detail.id)
        showToast('Baseline set as current active version.', 'success')
      } else if (action === 'delete') {
        await scopeApi.removeBaseline(detail.id)
        showToast('Baseline deleted successfully.', 'success')
        handleBack()
        return
      }
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const actOnItem = async (fn, successMsg) => {
    setActing(true)
    try {
      await fn()
      showToast(successMsg, 'success')
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const deliverablesList = detail?.deliverables || []
  const scopeItemsList = detail?.scope_items || []

  return (
    <PageAccessGuard featureName="project-baseline" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Scope Baseline Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `v${detail.version_no} · ${detail.title}` : 'Scope Baseline Details'}
          subTitle={
            detail && (
              <div className="d-flex align-items-center gap-1.5 mt-0.5">
                <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                  {detail.status}
                </Badge>
                {detail.is_current && <Badge bg="warning" className="text-dark fs-12 px-2 py-1">Current</Badge>}
              </div>
            )
          }
          onBack={handleBack}
          api={scopeApi}
          canUpdate={false}
          canDelete={isDraft && can.delete}
          onDelete={() => scopeApi.removeBaseline(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => scopeApi.baselineHistory(detail?.id)}
          historyModelName={`Baseline: ${detail?.title || projectCode}`}
          extraActions={
            detail && (
              <>
                {isDraft && can.update && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:pen-2-broken"
                    onClick={() => {
                      setBaselineEdit(true)
                      baselineModal.show()
                    }}
                  >
                    Edit
                  </AppButton>
                )}
                {detail.can_submit && can.submit && (
                  <AppButton
                    variant="soft-warning"
                    size="sm"
                    icon="solar:plain-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'submit',
                        'Submit Baseline',
                        'Are you sure you want to submit this scope baseline for approval?',
                        'warning',
                        'solar:plain-broken'
                      )
                    }
                  >
                    Submit
                  </AppButton>
                )}
                {detail.can_freeze && can.freeze && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:lock-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'freeze',
                        'Freeze Baseline',
                        'Are you sure you want to freeze this scope baseline? Edits will be locked and changes must be done via CR.',
                        'success',
                        'solar:lock-broken'
                      )
                    }
                  >
                    Freeze
                  </AppButton>
                )}
                {detail.can_set_current && can.update && (
                  <AppButton
                    variant="soft-info"
                    size="sm"
                    icon="solar:check-circle-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'setCurrent',
                        'Set Current Baseline',
                        'Are you sure you want to set this baseline as the current active version?',
                        'info',
                        'solar:check-circle-broken'
                      )
                    }
                  >
                    Set Current
                  </AppButton>
                )}
              </>
            )
          }
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3 mb-3">
                {/* Baseline Detail Card */}
                <DetailsCard title="Baseline Details" className="mb-3 border shadow-sm">
                  <DetailsField label="Version Number" value={`v${detail.version_no}`} fontMonospace />
                  <DetailsField label="Baseline Title" value={detail.title} />
                  <DetailsField label="Active Status">
                    {detail.is_current ? (
                      <Badge bg="success-subtle" className="text-success border border-success-subtle py-1.5 px-2">
                        Current Active
                      </Badge>
                    ) : (
                      <span className="text-muted fs-13">—</span>
                    )}
                  </DetailsField>
                  <DetailsField label="Approval Status">
                    <Badge bg="light" className="text-capitalize border text-dark fs-12">
                      {detail.status}
                    </Badge>
                  </DetailsField>
                  <DetailsField label="Created At" value={formatDate(detail.created_at)} />

                  <Col xs={12} className="mt-3">
                    {!isDraft ? (
                      <InfoAlert variant="warning" className="mb-0">
                        This baseline is {detail.status}. Edits are locked — raise a Change Request to alter scope.
                      </InfoAlert>
                    ) : (
                      <div className="text-muted small bg-light p-2.5 rounded border">
                        This baseline is a draft. You can add, edit, or delete deliverables and scope items before submitting it for approval.
                      </div>
                    )}
                  </Col>
                </DetailsCard>

                {/* Deliverables Card */}
                <Card className="border mb-3 shadow-sm">
                  <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
                    <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:box-broken" className="text-primary" />
                      Deliverables
                    </span>
                    <div className="d-flex align-items-center gap-1.5">
                      {can.auditViewModel && (
                        <AppButton
                          variant="soft-secondary"
                          size="sm"
                          icon="solar:history-broken"
                          onClick={() => setDeliverableModelHistoryOpen(true)}
                        >
                          Audit History
                        </AppButton>
                      )}
                      {isDraft && can.update && (
                        <AppButton
                          variant="soft-primary"
                          size="sm"
                          icon="solar:add-circle-broken"
                          onClick={() => {
                            setEditingDeliverable(null)
                            deliverableModal.show()
                          }}
                        >
                          Add Deliverable
                        </AppButton>
                      )}
                    </div>
                  </Card.Header>
                  <CardBody className="p-0">
                    {deliverablesList.length === 0 ? (
                      <div className="text-center py-4 text-muted small">No deliverables defined.</div>
                    ) : (
                      <Table responsive hover className="align-middle mb-0 text-nowrap table-centered card-table border-0">
                        <thead className="bg-light-subtle">
                          <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                            <th>Code</th>
                            <th>Name</th>
                            <th>Type</th>
                            <th className="text-center">Due</th>
                            <th className="text-center">Status</th>
                            {(can.auditView || (isDraft && can.update)) && <th className="text-end">Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {deliverablesList.map((d) => (
                            <tr key={d.id}>
                              <td className="font-monospace small">{d.code || '—'}</td>
                              <td className="fw-medium text-dark">{d.name}</td>
                              <td>
                                <Badge bg="light" className="text-dark border text-capitalize">
                                  {d.deliverable_type}
                                </Badge>
                              </td>
                              <td className="text-center">{d.due_date ? formatDate(d.due_date) : '—'}</td>
                              <td className="text-center">
                                <span className="badge bg-light border text-dark text-capitalize">{d.status}</span>
                              </td>
                              {(can.auditView || (isDraft && can.update)) && (
                                <td className="text-end">
                                  <div className="d-flex align-items-center justify-content-end gap-1">
                                    {can.auditView && (
                                      <AppButton
                                        variant="soft-secondary"
                                        size="sm"
                                        icon="solar:history-broken"
                                        onClick={() => {
                                          setSelectedDeliverableForHistory(d)
                                          setDeliverableHistoryOpen(true)
                                        }}
                                        title="View history"
                                      />
                                    )}
                                    {isDraft && can.update && (
                                      <>
                                        <AppButton
                                          variant="soft-secondary"
                                          size="sm"
                                          icon="solar:pen-2-broken"
                                          onClick={() => {
                                            setEditingDeliverable(d)
                                            deliverableModal.show()
                                          }}
                                        />
                                        <AppButton
                                          variant="soft-danger"
                                          size="sm"
                                          icon="solar:trash-bin-trash-broken"
                                          onClick={() =>
                                            actOnItem(
                                              () => scopeApi.removeDeliverable(d.id),
                                              'Deliverable removed successfully.'
                                            )
                                          }
                                        />
                                      </>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </CardBody>
                </Card>

                {/* Scope Items Card */}
                <Card className="border shadow-sm">
                  <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
                    <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:list-check-broken" className="text-primary" />
                      Scope Items
                    </span>
                    {isDraft && can.update && (
                      <AppButton
                        variant="soft-primary"
                        size="sm"
                        icon="solar:add-circle-broken"
                        onClick={() => {
                          setEditingItem(null)
                          scopeItemModal.show()
                        }}
                      >
                        Add Scope Item
                      </AppButton>
                    )}
                  </Card.Header>
                  <CardBody className="p-0">
                    {scopeItemsList.length === 0 ? (
                      <div className="text-center py-4 text-muted small">No scope items defined.</div>
                    ) : (
                      <Table responsive hover className="align-middle mb-0 text-nowrap table-centered card-table border-0">
                        <thead className="bg-light-subtle">
                          <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                            <th>Code</th>
                            <th>Name</th>
                            <th>Inclusion</th>
                            <th className="text-center">Effort (h)</th>
                            {isDraft && <th className="text-end">Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {scopeItemsList.map((s) => (
                            <tr key={s.id}>
                              <td className="font-monospace small">{s.code || '—'}</td>
                              <td className="fw-medium text-dark">{s.name}</td>
                              <td>
                                <Badge
                                  bg={
                                    s.inclusion === 'in_scope'
                                      ? 'success'
                                      : s.inclusion === 'out_of_scope' || s.inclusion === 'exclusion'
                                      ? 'secondary'
                                      : 'info'
                                  }
                                  className="text-capitalize"
                                >
                                  {String(s.inclusion).replace(/_/g, ' ')}
                                </Badge>
                              </td>
                              <td className="text-center font-monospace">{s.estimated_effort_hours ?? '—'}</td>
                              {isDraft && (
                                <td className="text-end">
                                  {can.update && (
                                    <AppButton
                                      variant="soft-secondary"
                                      size="sm"
                                      icon="solar:pen-2-broken"
                                      onClick={() => {
                                        setEditingItem(s)
                                        scopeItemModal.show()
                                      }}
                                    />
                                  )}
                                  {can.delete && (
                                    <AppButton
                                      variant="soft-danger"
                                      size="sm"
                                      icon="solar:trash-bin-trash-broken"
                                      className="ms-1"
                                      onClick={() =>
                                        actOnItem(
                                          () => scopeApi.removeScopeItem(s.id),
                                          'Scope item removed successfully.'
                                        )
                                      }
                                    />
                                  )}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </CardBody>
                </Card>
              </div>
            </Col>

            {detail?.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={detail.signatory_details}
                  signatory_history={detail.signatory_history}
                  objectId={detail.id}
                  modelName="ScopeBaseline"
                  status={detail.status}
                  uiPermissions={can}
                  onActionSuccess={loadDetail}
                />
              </Col>
            )}
          </Row>
        )}

        {/* Baseline Create/Edit Modal */}
        <BaselineModal
          show={baselineModal.open}
          onHide={baselineModal.hide}
          projectCode={projectCode}
          editRecord={baselineEdit && isDraft ? detail : null}
          onSuccess={loadDetail}
        />

        {/* Deliverable Modal */}
        <DeliverableModal
          show={deliverableModal.open}
          onHide={deliverableModal.hide}
          baselineId={detail?.id}
          record={editingDeliverable}
          deliverableTypeOptions={deliverableTypeOptions}
          onSuccess={loadDetail}
        />

        {/* Scope Item Modal */}
        <ScopeItemModal
          show={scopeItemModal.open}
          onHide={scopeItemModal.hide}
          baselineId={detail?.id}
          record={editingItem}
          scopeItems={scopeItemsList}
          deliverables={deliverablesList}
          inclusionOptions={inclusionOptions}
          onSuccess={loadDetail}
        />

        {/* Confirm Modal */}
        <ActionConfirmModal
          show={confirmConfig.show}
          onHide={() => setConfirmConfig((prev) => ({ ...prev, show: false }))}
          onConfirm={handleConfirmAction}
          actionName={confirmConfig.title}
          variant={confirmConfig.variant}
          icon={confirmConfig.icon}
          message={confirmConfig.message}
          submitting={acting}
        />

        {/* Deliverables History Modals */}
        {deliverableHistoryOpen && selectedDeliverableForHistory && (
          <RecordHistoryModal
            show={deliverableHistoryOpen}
            onHide={() => {
              setDeliverableHistoryOpen(false)
              setSelectedDeliverableForHistory(null)
            }}
            fetchData={() => scopeApi.deliverableHistory(selectedDeliverableForHistory.id)}
            modelName={`Deliverable: ${selectedDeliverableForHistory.name}`}
          />
        )}

        {deliverableModelHistoryOpen && (
          <HistoryViewModal
            show={deliverableModelHistoryOpen}
            onHide={() => setDeliverableModelHistoryOpen(false)}
            fetchData={scopeApi.deliverableModelHistory}
          />
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

// ── Baseline create/edit ──
const BaselineModal = ({ show, onHide, projectCode, editRecord, onSuccess }) => {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setTitle(editRecord?.title || '')
    }
  }, [show, editRecord])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = await (editRecord
        ? scopeApi.updateBaseline(editRecord.id, { title: title.trim() })
        : scopeApi.createBaseline({ project: projectCode, title: title.trim() }))
      showToast(editRecord ? 'Baseline updated.' : 'Baseline created.', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save baseline.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {editRecord ? 'Edit Baseline' : 'New Scope Baseline'}
        </Modal.Title>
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
            {editRecord ? 'Save Changes' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Deliverable Modal ──
const DeliverableModal = ({ show, onHide, baselineId, record, deliverableTypeOptions, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        code: record?.code || '',
        name: record?.name || '',
        deliverable_type: record?.deliverable_type || deliverableTypeOptions[0]?.value || 'product',
        due_date: record?.due_date || '',
        acceptance_criteria: record?.acceptance_criteria || '',
        description: record?.description || '',
      })
    }
  }, [show, record, deliverableTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.code?.trim()) return showToast('Code is required.', 'danger')
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        code: form.code.trim(),
        name: form.name.trim(),
        deliverable_type: form.deliverable_type,
        due_date: form.due_date || null,
        acceptance_criteria: form.acceptance_criteria || '',
        description: form.description || '',
      }
      if (record) {
        await scopeApi.updateDeliverable(record.id, body)
      } else {
        await scopeApi.createDeliverable({ scope_baseline: baselineId, ...body })
      }
      showToast(record ? 'Deliverable updated.' : 'Deliverable added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save deliverable.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {record ? 'Edit Deliverable' : 'Add Deliverable'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Code <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.code}
                onChange={(e) => set('code', e.target.value)}
                autoFocus={!record}
              />
            </Col>
            <Col md={6}>
              <Form.Label>
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                autoFocus={!!record}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={deliverableTypeOptions}
                value={form.deliverable_type}
                label="Type"
                onChange={(e) => set('deliverable_type', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Due Date</Form.Label>
              <Form.Control
                type="date"
                value={form.due_date}
                onChange={(e) => set('due_date', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Acceptance Criteria</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.acceptance_criteria}
                onChange={(e) => set('acceptance_criteria', e.target.value)}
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
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {record ? 'Save Changes' : 'Add'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Scope Item Modal ──
const ScopeItemModal = ({
  show,
  onHide,
  baselineId,
  record,
  scopeItems = [],
  deliverables = [],
  inclusionOptions,
  onSuccess,
}) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        name: record?.name || '',
        inclusion: record?.inclusion || 'in_scope',
        estimated_effort_hours: record?.estimated_effort_hours ?? '',
        parent: record?.parent || '',
        deliverable: record?.deliverable || '',
      })
    }
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const parentOptions = useMemo(
    () =>
      scopeItems
        .filter((x) => x.id !== record?.id)
        .map((x) => ({ value: x.id, label: `${x.name} (${x.code || 'No Code'})` })),
    [scopeItems, record]
  )

  const delOptions = useMemo(
    () => deliverables.map((x) => ({ value: x.id, label: `${x.name} (${x.code || 'No Code'})` })),
    [deliverables]
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        inclusion: form.inclusion,
        estimated_effort_hours: form.estimated_effort_hours === '' ? null : Number(form.estimated_effort_hours),
        parent: form.parent || null,
        deliverable: form.deliverable || null,
      }
      if (record) {
        await scopeApi.updateScopeItem(record.id, body)
      } else {
        await scopeApi.createScopeItem({ scope_baseline: baselineId, ...body })
      }
      showToast(record ? 'Scope item updated.' : 'Scope item added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save scope item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {record ? 'Edit Scope Item' : 'Add Scope Item'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={inclusionOptions}
                value={form.inclusion}
                label="Inclusion"
                onChange={(e) => set('inclusion', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <Form.Label>Effort (hours)</Form.Label>
              <Form.Control
                type="number"
                value={form.estimated_effort_hours}
                onChange={(e) => set('estimated_effort_hours', e.target.value)}
              />
            </Col>
            <Col md={8}>
              <UniversalSearchableDropdown
                options={parentOptions}
                value={form.parent}
                label="Parent Item"
                onChange={(e) => set('parent', e.target.value)}
                placeholder="Select parent (optional)..."
                showIcon={false}
              />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                options={delOptions}
                value={form.deliverable}
                label="Associated Deliverable"
                onChange={(e) => set('deliverable', e.target.value)}
                placeholder="Select deliverable (optional)..."
                showIcon={false}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {record ? 'Save Changes' : 'Add'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

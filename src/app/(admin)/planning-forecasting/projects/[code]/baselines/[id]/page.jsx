'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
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

  // History modals
  const [historyOpen, setHistoryOpen] = useState(false)
  const [modelHistoryOpen, setModelHistoryOpen] = useState(false)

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
        <div className="d-flex align-items-center gap-2 mb-3">
          <AppButton
            variant="light"
            size="sm"
            icon="solar:alt-arrow-left-broken"
            onClick={handleBack}
          >
            Back to Workspace
          </AppButton>
          <span className="text-muted">/</span>
          <span className="fw-semibold text-dark">v{detail?.version_no} · {detail?.title}</span>
        </div>

        <PageTitle title="Scope Baseline Details" />

        {detail && (
          <Row className="g-3">
            <Col lg={8}>
              {/* Baseline Detail Card */}
              <Card className="border mb-3 shadow-sm">
                <Card.Header className="py-2 border-bottom bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="mb-0 fw-semibold text-dark">
                      v{detail.version_no} · {detail.title}
                    </h6>
                    <span className={`badge bg-light text-capitalize border text-dark`}>
                      {detail.status}
                    </span>
                    {detail.is_current && <Badge bg="warning">Current</Badge>}
                  </div>
                  <div className="d-flex gap-1">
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
                    {detail.can_submit && can.update && (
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
                    {isDraft && can.delete && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        loading={acting}
                        onClick={() =>
                          triggerConfirm(
                            'delete',
                            'Delete Baseline',
                            'Are you sure you want to delete this scope baseline version?',
                            'danger',
                            'solar:trash-bin-trash-broken'
                          )
                        }
                      >
                        Delete
                      </AppButton>
                    )}
                    {can.auditView && (
                      <AppButton
                        variant="soft-secondary"
                        size="sm"
                        icon="solar:history-broken"
                        onClick={() => setHistoryOpen(true)}
                        title="View baseline history"
                      >
                        History
                      </AppButton>
                    )}
                    {can.auditViewModel && (
                      <ModelHistoryButton size="sm" onClick={() => setModelHistoryOpen(true)} />
                    )}
                  </div>
                </Card.Header>
                <CardBody className="p-3">
                  {!isDraft && (
                    <InfoAlert variant="warning" className="mb-0">
                      This baseline is {detail.status}. Edits are locked — raise a Change Request to alter scope.
                    </InfoAlert>
                  )}
                  {isDraft && (
                    <div className="text-muted small">
                      This baseline is a draft. You can add, edit, or delete deliverables and scope items before submitting it for approval.
                    </div>
                  )}
                </CardBody>
              </Card>

              {/* Deliverables Card */}
              <Card className="border mb-3 shadow-sm">
                <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
                  <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:box-broken" className="text-primary" />
                    Deliverables
                  </span>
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
                          {isDraft && <th className="text-end">Actions</th>}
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
                            {isDraft && (
                              <td className="text-end">
                                {can.update && (
                                  <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    icon="solar:pen-2-broken"
                                    onClick={() => {
                                      setEditingDeliverable(d)
                                      deliverableModal.show()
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
                                        () => scopeApi.removeDeliverable(d.id),
                                        'Deliverable removed successfully.'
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
            </Col>

            <Col lg={4}>
              {/* Signatory Card for baseline */}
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

        {/* History Modals */}
        <RecordHistoryModal
          show={historyOpen}
          onHide={() => setHistoryOpen(false)}
          fetchData={() => scopeApi.baselineHistory(detail?.id)}
          modelName={`Baseline: ${detail?.title || projectCode}`}
        />

        <HistoryViewModal
          show={modelHistoryOpen}
          onHide={() => setModelHistoryOpen(false)}
          fetchData={scopeApi.baselineModelHistory}
        />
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
        name: record?.name || '',
        deliverable_type: record?.deliverable_type || deliverableTypeOptions[0]?.value || 'milestone',
        due_date: record?.due_date || '',
        status: record?.status || 'not_started',
      })
    }
  }, [show, record, deliverableTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        deliverable_type: form.deliverable_type,
        due_date: form.due_date || null,
        status: form.status,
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
            <Col md={12}>
              <Form.Label>
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus />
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
              <Form.Control type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} />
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

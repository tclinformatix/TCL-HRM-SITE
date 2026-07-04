'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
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
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { scopeApi } from '../../../_features/scope/scopeApi'

export default function BaselineTab({
  projectCode,
  can,
  deliverableTypeOptions,
  inclusionOptions,
}) {
  const [baselines, setBaselines] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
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

  const loadBaselines = useCallback(async (selectId) => {
    setLoading(true)
    try {
      const data = await scopeApi.listBaselines(projectCode)
      const rows = data?.results || []
      setBaselines(rows)
      const pick = selectId || rows.find((b) => b.is_current)?.id || rows[0]?.id || null
      setSelectedId(pick)
    } catch (err) {
      showToast(err.message || 'Failed to load baselines.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      return
    }
    setDetailLoading(true)
    try {
      const data = await scopeApi.getBaseline(id)
      const d = data?.data || data
      setDetail(d)
    } catch (err) {
      showToast(err.message || 'Failed to load baseline.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBaselines()
  }, [loadBaselines])

  useEffect(() => {
    loadDetail(selectedId)
  }, [selectedId, loadDetail])

  const isDraft = detail?.status?.toLowerCase() === 'draft'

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
        setSelectedId(null)
      }
      await loadBaselines(selectedId)
      await loadDetail(selectedId)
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
      await loadDetail(selectedId)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const deliverables = detail?.deliverables || []
  const scopeItems = detail?.scope_items || []

  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="text-muted small me-2">Versions:</span>
        {loading ? (
          <Spinner size="sm" animation="border" />
        ) : baselines.length === 0 ? (
          <span className="text-muted small">None yet.</span>
        ) : (
          baselines.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`btn btn-sm ${selectedId === b.id ? 'btn-primary' : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`}
              onClick={() => setSelectedId(b.id)}
            >
              v{b.version_no}
              {b.is_current && <IconifyIcon icon="solar:check-circle-bold" className="text-warning" />}
            </button>
          ))
        )}
        {can.create && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:add-circle-broken"
            className="ms-auto"
            onClick={() => {
              setBaselineEdit(false)
              baselineModal.show()
            }}
          >
            New Baseline
          </AppButton>
        )}
      </div>

      {detailLoading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading baseline…
        </div>
      ) : !detail ? (
        <InfoAlert variant="info">Create the first scope baseline for this project.</InfoAlert>
      ) : (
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
                  {detail.can_freeze && can.update && (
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
                {deliverables.length === 0 ? (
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
                      {deliverables.map((d) => (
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
                {scopeItems.length === 0 ? (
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
                      {scopeItems.map((s) => (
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
              onActionSuccess={() => {
                loadBaselines(selectedId)
                loadDetail(selectedId)
              }}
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
        onSuccess={(saved) => loadBaselines(saved?.id)}
      />

      {/* Deliverable Modal */}
      <DeliverableModal
        show={deliverableModal.open}
        onHide={deliverableModal.hide}
        baselineId={detail?.id}
        record={editingDeliverable}
        deliverableTypeOptions={deliverableTypeOptions}
        onSuccess={() => loadDetail(selectedId)}
      />

      {/* Scope Item Modal */}
      <ScopeItemModal
        show={scopeItemModal.open}
        onHide={scopeItemModal.hide}
        baselineId={detail?.id}
        record={editingItem}
        scopeItems={scopeItems}
        deliverables={deliverables}
        inclusionOptions={inclusionOptions}
        onSuccess={() => loadDetail(selectedId)}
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
    </>
  )
}

// ── Baseline create/edit ──
const BaselineModal = ({ show, onHide, projectCode, editRecord, onSuccess }) => {
  const isEdit = Boolean(editRecord)
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) setTitle(isEdit ? editRecord.title : '')
  }, [show, isEdit, editRecord])

  const submit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = isEdit
        ? await scopeApi.updateBaseline(editRecord.id, { title: title.trim() })
        : await scopeApi.createBaseline({ project: projectCode, title: title.trim() })
      showToast(`Baseline ${isEdit ? 'updated' : 'created'} successfully.`, 'success')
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
          {isEdit ? 'Edit Baseline' : 'Create Scope Baseline'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Form.Label>
            Title <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scope Baseline v1"
            autoFocus
          />
          {!isEdit && <Form.Text muted>Version number is assigned automatically.</Form.Text>}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {isEdit ? 'Save' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Deliverable create/edit ──
const DeliverableModal = ({ show, onHide, baselineId, record, deliverableTypeOptions, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      code: record?.code || '',
      deliverable_type: record?.deliverable_type || 'product',
      due_date: record?.due_date || '',
      acceptance_criteria: record?.acceptance_criteria || '',
      description: record?.description || '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        code: form.code || undefined,
        deliverable_type: form.deliverable_type,
        due_date: form.due_date || null,
        acceptance_criteria: form.acceptance_criteria,
        description: form.description,
      }
      if (isEdit) {
        await scopeApi.updateDeliverable(record.id, body)
      } else {
        await scopeApi.createDeliverable({ scope_baseline: baselineId, ...body })
      }
      showToast(`Deliverable ${isEdit ? 'updated' : 'added'} successfully.`, 'success')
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
          {isEdit ? 'Edit Deliverable' : 'Add Deliverable'}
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
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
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
            <Col md={12}>
              <Form.Label>Acceptance Criteria</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.acceptance_criteria}
                onChange={(e) => set('acceptance_criteria', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            {isEdit ? 'Save' : 'Add'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Scope item create/edit ──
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
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    setForm({
      name: record?.name || '',
      code: record?.code || '',
      inclusion: record?.inclusion || 'in_scope',
      parent_item: record?.parent_item ? String(record.parent_item) : '',
      deliverable: record?.deliverable ? String(record.deliverable) : '',
      estimated_effort_hours: record?.estimated_effort_hours ?? '',
    })
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const parentOptions = useMemo(
    () =>
      scopeItems
        .filter((s) => s.id !== record?.id)
        .map((s) => ({ value: String(s.id), label: s.name })),
    [scopeItems, record]
  )

  const deliverableOptions = useMemo(
    () => deliverables.map((d) => ({ value: String(d.id), label: d.name })),
    [deliverables]
  )

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        name: form.name.trim(),
        code: form.code || undefined,
        inclusion: form.inclusion,
        parent_item: form.parent_item || null,
        deliverable: form.deliverable || null,
        estimated_effort_hours: form.estimated_effort_hours === '' ? null : Number(form.estimated_effort_hours),
      }
      if (isEdit) {
        await scopeApi.updateScopeItem(record.id, body)
      } else {
        await scopeApi.createScopeItem({ scope_baseline: baselineId, ...body })
      }
      showToast(`Scope item ${isEdit ? 'updated' : 'added'} successfully.`, 'success')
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
          {isEdit ? 'Edit Scope Item' : 'Add Scope Item'}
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
              <Form.Label>Code</Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={inclusionOptions}
                value={form.inclusion}
                label="Inclusion"
                onChange={(e) => set('inclusion', e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Estimated Effort (h)</Form.Label>
              <Form.Control
                type="number"
                value={form.estimated_effort_hours}
                onChange={(e) => set('estimated_effort_hours', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={parentOptions}
                value={form.parent_item}
                label="Parent Item"
                onChange={(e) => set('parent_item', e.target.value)}
                placeholder="None (top-level)"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={deliverableOptions}
                value={form.deliverable}
                label="Linked Deliverable"
                onChange={(e) => set('deliverable', e.target.value)}
                placeholder="None"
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
            {isEdit ? 'Save' : 'Add'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

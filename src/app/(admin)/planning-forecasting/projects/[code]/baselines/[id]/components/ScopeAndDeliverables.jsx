'use client'

import { useState, useEffect, useMemo } from 'react'
import { Col, Form, Modal, Row, Button } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { scopeApi } from '@/app/(admin)/planning-forecasting/projects/utils/scopeApi'

import DeliverablesTable from './DeliverablesTable'
import ScopeItemsTable from './ScopeItemsTable'

export default function ScopeAndDeliverables({ detail, can, loadDetail, deliverableTypeOptions, inclusionOptions }) {
  const isDraft = detail?.status?.toLowerCase() === 'draft'

  // Modals state
  const deliverableModal = useModal()
  const scopeItemModal = useModal()
  const [editingDeliverable, setEditingDeliverable] = useState(null)
  const [editingItem, setEditingItem] = useState(null)

  const [deliverableHistoryOpen, setDeliverableHistoryOpen] = useState(false)
  const [selectedDeliverableForHistory, setSelectedDeliverableForHistory] = useState(null)
  const [deliverableModelHistoryOpen, setDeliverableModelHistoryOpen] = useState(false)

  const [scopeItemHistoryOpen, setScopeItemHistoryOpen] = useState(false)
  const [selectedScopeItemForHistory, setSelectedScopeItemForHistory] = useState(null)
  const [scopeItemModelHistoryOpen, setScopeItemModelHistoryOpen] = useState(false)

  const [acting, setActing] = useState(false)

  // Delete confirmation state
  const [deleteConfirm, setDeleteConfirm] = useState({
    show: false,
    type: null, // 'deliverable' | 'scopeItem'
    record: null,
  })

  const triggerDelete = (type, record) => {
    setDeleteConfirm({
      show: true,
      type,
      record,
    })
  }

  const handleDeleteConfirm = async () => {
    const { type, record } = deleteConfirm
    setDeleteConfirm((prev) => ({ ...prev, show: false }))
    if (!record) return

    if (type === 'deliverable') {
      await actOnItem(() => scopeApi.removeDeliverable(record.id), 'Deliverable removed successfully.')
    } else if (type === 'scopeItem') {
      await actOnItem(() => scopeApi.removeScopeItem(record.id), 'Scope item removed successfully.')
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
    <>
      <DeliverablesTable
        data={deliverablesList}
        can={can}
        isDraft={isDraft}
        acting={acting}
        onHistory={(d) => {
          setSelectedDeliverableForHistory(d)
          setDeliverableHistoryOpen(true)
        }}
        onEdit={(d) => {
          setEditingDeliverable(d)
          deliverableModal.show()
        }}
        onDelete={(d) => triggerDelete('deliverable', d)}
        onAuditHistoryClick={() => setDeliverableModelHistoryOpen(true)}
        onAddClick={() => {
          setEditingDeliverable(null)
          deliverableModal.show()
        }}
      />

      <ScopeItemsTable
        data={scopeItemsList}
        can={can}
        isDraft={isDraft}
        acting={acting}
        onHistory={(s) => {
          setSelectedScopeItemForHistory(s)
          setScopeItemHistoryOpen(true)
        }}
        onEdit={(s) => {
          setEditingItem(s)
          scopeItemModal.show()
        }}
        onDelete={(s) => triggerDelete('scopeItem', s)}
        onAuditHistoryClick={() => setScopeItemModelHistoryOpen(true)}
        onAddClick={() => {
          setEditingItem(null)
          scopeItemModal.show()
        }}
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

      {/* Scope Items History Modals */}
      {scopeItemHistoryOpen && selectedScopeItemForHistory && (
        <RecordHistoryModal
          show={scopeItemHistoryOpen}
          onHide={() => {
            setScopeItemHistoryOpen(false)
            setSelectedScopeItemForHistory(null)
          }}
          fetchData={() => scopeApi.scopeItemHistory(selectedScopeItemForHistory.id)}
          modelName={`Scope Item: ${selectedScopeItemForHistory.name}`}
        />
      )}

      {scopeItemModelHistoryOpen && (
        <HistoryViewModal
          show={scopeItemModelHistoryOpen}
          onHide={() => setScopeItemModelHistoryOpen(false)}
          fetchData={scopeApi.scopeItemModelHistory}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ActionConfirmModal
        show={deleteConfirm.show}
        onHide={() => setDeleteConfirm({ show: false, type: null, record: null })}
        onConfirm={handleDeleteConfirm}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message={`Are you sure you want to delete this ${deleteConfirm.type === 'deliverable' ? 'deliverable' : 'scope item'}?`}
        itemName={deleteConfirm.record?.name || deleteConfirm.record?.code}
        submitting={acting}
      />
    </>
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
        <Modal.Title className="fs-16 fw-semibold text-primary">{record ? 'Edit Deliverable' : 'Add Deliverable'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Code <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} autoFocus={!record} />
            </Col>
            <Col md={6}>
              <Form.Label>
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus={!!record} />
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
              <Form.Control as="textarea" rows={2} value={form.acceptance_criteria} onChange={(e) => set('acceptance_criteria', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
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
const ScopeItemModal = ({ show, onHide, baselineId, record, scopeItems = [], deliverables = [], inclusionOptions, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        code: record?.code || '',
        name: record?.name || '',
        inclusion: record?.inclusion || 'in_scope',
        estimated_effort_hours: record?.estimated_effort_hours ?? '',
        parent_item: record?.parent_item || record?.parent || '',
        deliverable: record?.deliverable || '',
      })
    }
  }, [show, record])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const parentOptions = useMemo(
    () => scopeItems.filter((x) => x.id !== record?.id).map((x) => ({ value: x.id, label: `${x.name} (${x.code || 'No Code'})` })),
    [scopeItems, record],
  )

  const delOptions = useMemo(() => deliverables.map((x) => ({ value: x.id, label: `${x.name} (${x.code || 'No Code'})` })), [deliverables])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.code?.trim()) return showToast('Code is required.', 'danger')
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        code: form.code.trim(),
        name: form.name.trim(),
        inclusion: form.inclusion,
        estimated_effort_hours: form.estimated_effort_hours === '' ? null : Number(form.estimated_effort_hours),
        parent_item: form.parent_item || null,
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
        <Modal.Title className="fs-16 fw-semibold text-primary">{record ? 'Edit Scope Item' : 'Add Scope Item'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={4}>
              <Form.Label>
                Code <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} autoFocus={!record} />
            </Col>
            <Col md={8}>
              <Form.Label>
                Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus={!!record} />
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
              <Form.Control type="number" value={form.estimated_effort_hours} onChange={(e) => set('estimated_effort_hours', e.target.value)} />
            </Col>
            <Col md={8}>
              <UniversalSearchableDropdown
                options={parentOptions}
                value={form.parent_item}
                label="Parent Item"
                onChange={(e) => set('parent_item', e.target.value)}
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

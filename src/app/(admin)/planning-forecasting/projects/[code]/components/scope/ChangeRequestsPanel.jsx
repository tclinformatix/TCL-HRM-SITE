'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useModulePermissions from '@/hooks/useModulePermissions'
import { scopeApi } from '../../../utils/scopeApi'

export default function ChangeRequestsPanel({
  projectCode,
  can: parentCan,
  changeTypeOptions,
  inclusionOptions,
  lineActionOptions,
  scopeItemsList,
}) {
  const { loading: permissionsLoading, can } = useModulePermissions('project-change-request')

  const [crs, setCrs] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)

  const crModal = useModal()
  const lineModal = useModal()

  const [editingCR, setEditingCR] = useState(null)
  const [crHistoryOpen, setCrHistoryOpen] = useState(false)
  const [crModelHistoryOpen, setCrModelHistoryOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await scopeApi.listCRs(projectCode)
      setCrs(data?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load change requests.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  useEffect(() => {
    load()
  }, [load])

  const openCR = async (cr) => {
    setSelected(cr)
    try {
      const d = await scopeApi.getCR(cr.id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const submitCR = async () => {
    setActing(true)
    try {
      await scopeApi.submitCR(detail.id)
      showToast('Change request submitted successfully.', 'success')
      await load()
      // Reload current CR details
      const d = await scopeApi.getCR(detail.id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Submit failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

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
      <Row className="g-3">
        <Col lg={detail ? 6 : 12}>
          <Card className="border shadow-sm">
            <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
              <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:refresh-square-broken" className="text-primary" />
                Change Requests
              </span>
              <div className="d-flex align-items-center gap-1.5">
                {can.auditViewModel && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:history-broken"
                    onClick={() => setCrModelHistoryOpen(true)}
                  >
                    Audit History
                  </AppButton>
                )}
                {can.create && (
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    icon="solar:add-circle-broken"
                    onClick={() => {
                      setEditingCR(null)
                      crModal.show()
                    }}
                  >
                    New CR
                  </AppButton>
                )}
              </div>
            </Card.Header>
            <CardBody className="p-0">
              {loading ? (
                <div className="text-center py-4 text-muted small">
                  <Spinner size="sm" animation="border" className="me-2" />
                  Loading change requests…
                </div>
              ) : crs.length === 0 ? (
                <div className="text-center py-4 text-muted small">No change requests found.</div>
              ) : (
                <Table responsive hover className="align-middle mb-0 text-nowrap table-centered card-table border-0">
                  <thead className="bg-light-subtle">
                    <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                      <th>CR Number</th>
                      <th>Title</th>
                      <th>Type</th>
                      <th className="text-end">Impact (days/cost)</th>
                      <th className="text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {crs.map((cr) => (
                      <tr
                        key={cr.id}
                        role="button"
                        onClick={() => openCR(cr)}
                        className={selected?.id === cr.id ? 'table-active' : ''}
                      >
                        <td className="font-monospace small fw-semibold text-dark">{cr.cr_number || '—'}</td>
                        <td>{cr.title}</td>
                        <td className="text-capitalize">{cr.change_type}</td>
                        <td className="text-end font-monospace">
                          {cr.impact_schedule_days ?? 0}d / {cr.impact_cost ?? 0}
                        </td>
                        <td className="text-center">
                          <StatusBadge value={cr.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>

        {detail && (
          <Col lg={6}>
            <Card className="border shadow-sm">
              <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
                <span className="fw-semibold fs-13 text-dark">
                  {detail.cr_number} · {detail.title}
                </span>
                <div className="d-flex align-items-center gap-1.5">
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:history-broken"
                      onClick={() => setCrHistoryOpen(true)}
                      title="View history"
                    />
                  )}
                  {detail.status === 'draft' && can.update && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:pen-2-broken"
                      onClick={() => {
                        setEditingCR(detail)
                        crModal.show()
                      }}
                      title="Edit"
                    />
                  )}
                  <StatusBadge value={detail.status} />
                </div>
              </Card.Header>
              <CardBody className="p-3">
                {detail.resulting_baseline && (
                  <div className="mb-3 small text-muted">
                    Resulting baseline:{' '}
                    <EntityLink type="scope_baseline" id={detail.resulting_baseline} projectCode={projectCode} label="View version" />
                  </div>
                )}

                {detail.description && (
                  <div className="mb-2.5 small text-muted">
                    <span className="fw-semibold d-block text-dark">Description:</span>
                    {detail.description}
                  </div>
                )}

                {detail.justification && (
                  <div className="mb-3 small text-muted">
                    <span className="fw-semibold d-block text-dark">Justification:</span>
                    {detail.justification}
                  </div>
                )}

                <div className="d-flex justify-content-between align-items-center mb-2 mt-3">
                  <span className="fw-semibold small text-muted">Change Lines</span>
                  {detail.status === 'draft' && can.update && (
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      icon="solar:add-circle-broken"
                      onClick={() => lineModal.show()}
                    >
                      Add Line
                    </AppButton>
                  )}
                </div>

                {(detail.lines || []).length === 0 ? (
                  <div className="py-3 text-center text-muted small border rounded bg-light-subtle mb-3">
                    No change lines added yet.
                  </div>
                ) : (
                  <Table responsive bordered className="align-middle mb-3 small">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted" style={{ fontSize: '0.75rem' }}>
                        <th>Action</th>
                        <th>Target Item / Proposed</th>
                        <th className="text-center">Applied</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="text-capitalize fw-semibold text-dark">{l.action}</td>
                          <td>
                            {l.target_scope_item_name || l.target_scope_item ? (
                              <div>
                                <span className="text-muted small">Target:</span> {l.target_scope_item_name || l.target_scope_item}
                              </div>
                            ) : null}
                            {l.proposed_payload?.name ? (
                              <div>
                                <span className="text-muted small">Proposed:</span> {l.proposed_payload.name}
                                {l.proposed_payload.inclusion && (
                                  <Badge bg="light" className="text-dark border ms-1 text-capitalize">
                                    {String(l.proposed_payload.inclusion).replace(/_/g, ' ')}
                                  </Badge>
                                )}
                              </div>
                            ) : null}
                          </td>
                          <td className="text-center">
                            {l.applied ? <Badge bg="success">Applied</Badge> : <Badge bg="secondary">Pending</Badge>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}

                {detail.status === 'draft' && can.update && (
                  <AppButton
                    variant="warning"
                    size="sm"
                    icon="solar:plain-broken"
                    loading={acting}
                    disabled={(detail.lines || []).length === 0}
                    onClick={submitCR}
                    className="w-100"
                  >
                    Submit Change Request
                  </AppButton>
                )}
              </CardBody>
            </Card>
          </Col>
        )}

        {/* CR Create/Edit Modal */}
        <CRModal
          show={crModal.open}
          onHide={crModal.hide}
          projectCode={projectCode}
          changeTypeOptions={changeTypeOptions}
          editRecord={editingCR}
          onSuccess={async () => {
            await load()
            if (editingCR && detail?.id === editingCR.id) {
              const d = await scopeApi.getCR(editingCR.id)
              setDetail(d?.data || d)
            }
          }}
        />

        {/* Add Line Modal */}
        <AddLineModal
          show={lineModal.open}
          onHide={lineModal.hide}
          crId={detail?.id}
          inclusionOptions={inclusionOptions}
          lineActionOptions={lineActionOptions}
          scopeItemsList={scopeItemsList}
          onSuccess={() => openCR(detail)}
        />
      </Row>

      {/* CR History Modals */}
      {crHistoryOpen && detail && (
        <RecordHistoryModal
          show={crHistoryOpen}
          onHide={() => setCrHistoryOpen(false)}
          fetchData={() => scopeApi.crHistory(detail.id)}
          modelName={`Change Request: ${detail.cr_number || detail.title}`}
        />
      )}

      {crModelHistoryOpen && (
        <HistoryViewModal
          show={crModelHistoryOpen}
          onHide={() => setCrModelHistoryOpen(false)}
          fetchData={scopeApi.crModelHistory}
        />
      )}
    </>
  )
}

// ── CR Create/Edit Modal ──
const CRModal = ({ show, onHide, projectCode, changeTypeOptions, editRecord, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        title: editRecord?.title || '',
        change_type: editRecord?.change_type || changeTypeOptions[0]?.value || 'modification',
        impact_schedule_days: editRecord?.impact_schedule_days ?? '',
        impact_cost: editRecord?.impact_cost ?? '',
        description: editRecord?.description || '',
        justification: editRecord?.justification || '',
      })
    }
  }, [show, editRecord, changeTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const payload = {
        title: form.title.trim(),
        change_type: form.change_type,
        impact_schedule_days: form.impact_schedule_days === '' ? null : Number(form.impact_schedule_days),
        impact_cost: form.impact_cost === '' ? null : Number(form.impact_cost),
        description: form.description,
        justification: form.justification,
      }

      if (editRecord) {
        await scopeApi.updateCR(editRecord.id, payload)
        showToast('Change request updated successfully.', 'success')
      } else {
        await scopeApi.createCR({
          project: projectCode,
          ...payload,
        })
        showToast('Change request created successfully.', 'success')
      }
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save CR.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {editRecord ? 'Edit Change Request' : 'Create Change Request'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={changeTypeOptions}
                value={form.change_type}
                label="Type"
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
            {editRecord ? 'Save Changes' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Add Change Line Modal ──
const AddLineModal = ({
  show,
  onHide,
  crId,
  inclusionOptions,
  lineActionOptions,
  scopeItemsList = [],
  onSuccess,
}) => {
  const [action, setAction] = useState('add')
  const [name, setName] = useState('')
  const [inclusion, setInclusion] = useState('in_scope')
  const [target, setTarget] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setAction('add')
      setName('')
      setInclusion('in_scope')
      setTarget('')
    }
  }, [show])

  const targetOptions = useMemo(
    () =>
      scopeItemsList.map((item) => ({
        value: item.id,
        label: `${item.name} (${item.code || 'No Code'})`,
      })),
    [scopeItemsList]
  )

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const body = { action }
      if (action === 'add') {
        body.proposed_payload = { name: name.trim(), inclusion }
      } else {
        body.target_scope_item = target || null
        if (action === 'modify') {
          body.proposed_payload = { name: name.trim() }
        }
      }
      await scopeApi.addCRLine(crId, body)
      showToast('Change line added.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Add Change Line</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={lineActionOptions}
              value={action}
              label="Action"
              onChange={(e) => setAction(e.target.value)}
              showIcon={false}
              hidePlaceholderOption
            />
          </div>
          {action !== 'remove' && (
            <div className="mb-3">
              <Form.Label>Item Name</Form.Label>
              <Form.Control
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pedestrian walkway"
              />
            </div>
          )}
          {action === 'add' && (
            <div className="mb-3">
              <UniversalSearchableDropdown
                options={inclusionOptions}
                value={inclusion}
                label="Inclusion"
                onChange={(e) => setInclusion(e.target.value)}
                showIcon={false}
                hidePlaceholderOption
              />
            </div>
          )}
          {action !== 'add' && (
            <div className="mb-3">
              <UniversalSearchableDropdown
                options={targetOptions}
                value={target}
                label="Target Scope Item"
                onChange={(e) => setTarget(e.target.value)}
                placeholder="Select existing scope item..."
                showIcon={false}
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Add Line
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import StatusBadge from '@/components/planning/StatusBadge'
import useOpt from '@/hooks/useOpt'
import { actionItemApi } from '../../utils/stakeholderApi'
import { riskApi, issueApi } from '../../../risk/utils/riskApi'

const ActionItemsModal = ({ show, onHide, meeting, projectCode, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [utilsData, setUtilsData] = useState(null)
  const [risks, setRisks] = useState([])
  const [issues, setIssues] = useState([])
  const [form, setForm] = useState({
    description: '',
    owner: '',
    due_date: '',
    status: 'open',
    linked_risk: '',
    linked_issue: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const load = useCallback(async () => {
    if (!meeting) return
    setLoading(true)
    try {
      const d = await actionItemApi.list(meeting.id)
      setRows(d?.results || d || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [meeting])

  useEffect(() => {
    if (show) {
      load()
    }
  }, [show, load])

  useEffect(() => {
    if (show && projectCode) {
      actionItemApi.utils(projectCode)
        .then(res => setUtilsData(res))
        .catch(() => {})

      riskApi.list(projectCode)
        .then(res => setRisks(res?.results || res || []))
        .catch(() => {})

      issueApi.list(projectCode)
        .then(res => setIssues(res?.results || res || []))
        .catch(() => {})
    }
  }, [show, projectCode])

  const employeeOptions = useOpt(utilsData?.employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const statusOptions = useOpt(utilsData?.action_item_status)
  const riskOptions = useOpt(risks, 'id', 'title')
  const issueOptions = useOpt(issues, 'id', 'title')

  const startEdit = (r) => {
    setEditingId(r.id)
    setForm({
      description: r.description || '',
      owner: r.owner || '',
      due_date: r.due_date || '',
      status: r.status || 'open',
      linked_risk: r.linked_risk || '',
      linked_issue: r.linked_issue || ''
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm({
      description: '',
      owner: '',
      due_date: '',
      status: 'open',
      linked_risk: '',
      linked_issue: ''
    })
  }

  const submitForm = async (e) => {
    e.preventDefault()
    if (!form.description.trim()) return showToast('Description is required.', 'danger')

    setSubmitting(true)
    try {
      const body = {
        description: form.description.trim(),
        owner: form.owner || null,
        due_date: form.due_date || null,
        status: form.status || 'open',
        linked_risk: form.linked_risk || null,
        linked_issue: form.linked_issue || null
      }

      if (editingId) {
        await actionItemApi.update(editingId, body)
        showToast('Action item updated.', 'success')
      } else {
        await actionItemApi.create({
          meeting: meeting.id,
          ...body
        })
        showToast('Action item added.', 'success')
      }
      cancelEdit()
      load()
    } catch (err) {
      showToast(err.message || 'Failed to save action item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const remove = async (r) => {
    try {
      await actionItemApi.remove(r.id)
      showToast('Removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="xl">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Action Items · {meeting?.title}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <div className="text-muted small py-3"><Spinner size="sm" animation="border" className="me-2" />Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-muted small py-3">No action items.</div>
        ) : (
          <Table responsive bordered className="align-middle mb-4">
            <thead className="bg-light-subtle">
              <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                <th>Description</th>
                <th>Owner</th>
                <th>Due</th>
                <th>Status</th>
                <th>Linked Item</th>
                {can.update && <th style={{ width: '90px' }}></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const ownerEmp = utilsData?.employee?.find(e => String(e.employee_id) === String(r.owner))
                const ownerName = ownerEmp ? `${ownerEmp.employee_full_name} (${ownerEmp.employee_id})` : r.owner || '—'

                const linkedRiskObj = risks.find(rk => String(rk.id) === String(r.linked_risk))
                const linkedRiskName = linkedRiskObj ? `Risk: ${linkedRiskObj.title}` : null

                const linkedIssueObj = issues.find(is => String(is.id) === String(r.linked_issue))
                const linkedIssueName = linkedIssueObj ? `Issue: ${linkedIssueObj.title}` : null

                const linkedName = linkedRiskName || linkedIssueName || '—'

                return (
                  <tr key={r.id}>
                    <td>{r.description}</td>
                    <td className="small">{ownerName}</td>
                    <td className="small">{r.due_date || '—'}</td>
                    <td><StatusBadge value={r.status} /></td>
                    <td className="small">{linkedName}</td>
                    {can.update && (
                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-1">
                          <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => startEdit(r)} />
                          {can.delete && (
                            <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} />
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}

        {can.create && (
          <Form onSubmit={submitForm} className="border-top pt-3">
            <h6 className="fs-13 fw-semibold text-secondary mb-3">
              {editingId ? 'Edit Action Item' : 'Add Action Item'}
            </h6>
            <Row className="g-3 align-items-end">
              <Col md={12}>
                <Form.Label>Description <span className="text-danger">*</span></Form.Label>
                <Form.Control value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Describe action..." />
              </Col>
              
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={employeeOptions}
                  value={form.owner}
                  label="Owner"
                  placeholder="Select Owner"
                  onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                  showIcon={false}
                />
              </Col>
              <Col md={6}>
                <Form.Label>Due Date</Form.Label>
                <Form.Control type="date" value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  options={statusOptions}
                  value={form.status}
                  label="Status"
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={4}>
                <UniversalSearchableDropdown
                  options={riskOptions}
                  value={form.linked_risk}
                  label="Linked Risk"
                  placeholder="None"
                  onChange={(e) => setForm((f) => ({ ...f, linked_risk: e.target.value }))}
                  showIcon={false}
                />
              </Col>
              <Col md={4}>
                <UniversalSearchableDropdown
                  options={issueOptions}
                  value={form.linked_issue}
                  label="Linked Issue"
                  placeholder="None"
                  onChange={(e) => setForm((f) => ({ ...f, linked_issue: e.target.value }))}
                  showIcon={false}
                />
              </Col>

              <Col md={12} className="text-end mt-4">
                {editingId && (
                  <AppButton variant="light" size="sm" onClick={cancelEdit} className="me-2" disabled={submitting}>
                    Cancel Edit
                  </AppButton>
                )}
                <AppButton variant="primary" size="sm" type="submit" icon="solar:check-circle-broken" loading={submitting}>
                  {editingId ? 'Save' : 'Add'}
                </AppButton>
              </Col>
            </Row>
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <AppButton variant="light" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default ActionItemsModal

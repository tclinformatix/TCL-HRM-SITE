
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import ModalFooter from '@/components/ui/ModalFooter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { actionItemApi } from '../../utils/stakeholderApi'
import { riskApi, issueApi } from '../../../risk/utils/riskApi'

const ActionItemsModal = ({ show, onHide, meeting, projectCode, record, onSuccess }) => {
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

  useEffect(() => {
    if (show) {
      if (record) {
        setForm({
          description: record.description || '',
          owner: record.owner || '',
          due_date: record.due_date || '',
          status: record.status || 'open',
          linked_risk: record.linked_risk || '',
          linked_issue: record.linked_issue || ''
        })
      } else {
        setForm({
          description: '',
          owner: '',
          due_date: '',
          status: 'open',
          linked_risk: '',
          linked_issue: ''
        })
      }
    }
  }, [show, record])

  const employeeOptions = useOpt(utilsData?.employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const statusOptions = useOpt(utilsData?.action_item_status)
  const riskOptions = useOpt(risks, 'id', 'title')
  const issueOptions = useOpt(issues, 'id', 'title')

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

      if (record?.id) {
        await actionItemApi.update(record.id, body)
        showToast('Action item updated.', 'success')
      } else {
        await actionItemApi.create({
          meeting: meeting.id,
          ...body
        })
        showToast('Action item added.', 'success')
      }
      if (onSuccess) onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save action item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {record ? 'Edit Action Item' : 'Add Action Item'} · {meeting?.title}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submitForm}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>Description <span className="text-danger">*</span></Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.description ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Describe action..."
              />
            </Col>
            
            <Col md={6}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.owner ?? ''}
                label="Owner"
                placeholder="Select Owner"
                onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Due Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.due_date ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={form.status ?? ''}
                label="Status"
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                showIcon={false}
                hidePlaceholderOption
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={riskOptions}
                value={form.linked_risk ?? ''}
                label="Linked Risk"
                placeholder="None"
                onChange={(e) => setForm((f) => ({ ...f, linked_risk: e.target.value }))}
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                options={issueOptions}
                value={form.linked_issue ?? ''}
                label="Linked Issue"
                placeholder="None"
                onChange={(e) => setForm((f) => ({ ...f, linked_issue: e.target.value }))}
                showIcon={false}
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={record ? 'Save' : 'Add'}
          submitting={submitting}
          submitIcon="solar:check-circle-broken"
        />
      </Form>
    </Modal>
  )
}

export default ActionItemsModal

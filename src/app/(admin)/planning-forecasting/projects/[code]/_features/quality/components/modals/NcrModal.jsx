import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ncrApi } from '../../qualityApi'

const ENTITY_TYPES = [
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'scopeitem', label: 'Scope Item' },
  { value: 'scheduletask', label: 'Schedule Task' },
  { value: 'milestone', label: 'Milestone' }
]

const NcrModal = ({ show, onHide, projectCode, utilsData, utilsLoading, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const severityOptions = useOpt(utilsData?.severity)
  const qualityStandardOptions = useOpt(utilsData?.quality_standard, 'id', (q) => q.code ? `${q.code} · ${q.name}` : q.name)

  useEffect(() => {
    if (show) {
      const defaultSeverity = utilsData?.severity && 'major' in utilsData.severity ? 'major' : (utilsData?.severity ? Object.keys(utilsData.severity)[0] : 'major')
      setForm({
        severity: defaultSeverity,
        standard: '',
        entity_type: '',
        entity_id: '',
        rca: '',
        linked_defect: '',
        cost_of_nonconformance: '',
        description: '',
        nonconformity_detail: '',
      })
    }
  }, [show, utilsData])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description?.trim()) return showToast('Description is required.', 'danger')
    if (form.entity_type && !form.entity_id?.trim()) return showToast('Entity UUID is required when Entity Type is selected.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        project: projectCode,
        severity: form.severity || 'major',
        description: form.description.trim(),
        nonconformity_detail: form.nonconformity_detail ? form.nonconformity_detail.trim() : '',
        standard: form.standard || null,
        rca: form.rca?.trim() || null,
        linked_defect: form.linked_defect?.trim() || null,
        cost_of_nonconformance: form.cost_of_nonconformance !== '' ? Number(form.cost_of_nonconformance) : null,
      }

      if (form.entity_type) {
        payload.entity_type = form.entity_type
        payload.entity_id = form.entity_id.trim()
      }

      await ncrApi.create(payload)
      showToast('NCR raised.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to raise NCR.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New NCR</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {utilsLoading ? (
            <div className="text-center py-5 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading options…
            </div>
          ) : (
            <Row className="g-3">
              <Col md={6}>
                <UniversalSearchableDropdown
                  options={severityOptions}
                  value={form.severity || ''}
                  label="Severity"
                  onChange={(e) => set('severity', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>

              <Col md={6}>
                <UniversalSearchableDropdown
                  options={qualityStandardOptions}
                  value={form.standard || ''}
                  label="Quality Standard"
                  onChange={(e) => set('standard', e.target.value)}
                  placeholder="Select Quality Standard"
                  showIcon={false}
                />
              </Col>

              <Col md={6}>
                <UniversalSearchableDropdown
                  options={ENTITY_TYPES}
                  value={form.entity_type || ''}
                  label="Entity Type"
                  onChange={(e) => set('entity_type', e.target.value)}
                  placeholder="Select Entity Type"
                  showIcon={false}
                />
              </Col>

              <Col md={6}>
                <Form.Label>Entity UUID {form.entity_type && <span className="text-danger">*</span>}</Form.Label>
                <Form.Control
                  value={form.entity_id || ''}
                  onChange={(e) => set('entity_id', e.target.value)}
                  placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                  disabled={!form.entity_type}
                />
              </Col>

              <Col md={4}>
                <Form.Label>RCA UUID</Form.Label>
                <Form.Control
                  value={form.rca || ''}
                  onChange={(e) => set('rca', e.target.value)}
                  placeholder="Enter RCA UUID"
                />
              </Col>

              <Col md={4}>
                <Form.Label>Linked Defect UUID</Form.Label>
                <Form.Control
                  value={form.linked_defect || ''}
                  onChange={(e) => set('linked_defect', e.target.value)}
                  placeholder="Enter Defect UUID"
                />
              </Col>

              <Col md={4}>
                <Form.Label>Cost of Non-conformance</Form.Label>
                <Form.Control
                  type="number"
                  value={form.cost_of_nonconformance || ''}
                  onChange={(e) => set('cost_of_nonconformance', e.target.value)}
                  placeholder="e.g. 1500"
                />
              </Col>

              <Col md={12}>
                <Form.Label>Description <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description || ''}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Describe the non-conformance..."
                  autoFocus
                />
              </Col>

              <Col md={12}>
                <Form.Label>Non-conformity detail</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.nonconformity_detail || ''}
                  onChange={(e) => set('nonconformity_detail', e.target.value)}
                  placeholder="Add additional non-conformity details..."
                />
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting || utilsLoading}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting || utilsLoading}>
            {submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Raise'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default NcrModal

import { useEffect, useState } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { ncrApi } from '../../qualityApi'

const ENTITY_TYPES = [
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'scopeitem', label: 'Scope Item' },
  { value: 'scheduletask', label: 'Schedule Task' },
  { value: 'milestone', label: 'Milestone' },
]

const NcrModal = ({ show, onHide, projectCode, utilsData, utilsLoading, onSuccess, ncr = null }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const severityOptions = useOpt(utilsData?.severity)
  const qualityStandardOptions = useOpt(utilsData?.quality_standard, 'id', (q) => (q.code ? `${q.code} · ${q.name}` : q.name))
  const rcaOptions = useOpt(utilsData?.rca, 'id', (r) => r.root_cause || `RCA (${r.id.slice(0, 8)})`)
  const defectOptions = useOpt(utilsData?.defects, 'id', 'title')
  const entityIdOptions = useOpt(utilsData?.contents, 'id', 'display_name')

  useEffect(() => {
    if (show) {
      const defaultSeverity =
        utilsData?.severity && 'major' in utilsData.severity ? 'major' : utilsData?.severity ? Object.keys(utilsData.severity)[0] : 'major'
      if (ncr) {
        setForm({
          severity: ncr.severity || defaultSeverity,
          standard: ncr.standard || '',
          entity_type: ncr.entity_type || '',
          entity_id: ncr.object_id || '',
          rca: ncr.rca || '',
          linked_defect: ncr.linked_defect || '',
          cost_of_nonconformance: ncr.cost_of_nonconformance || '',
          description: ncr.description || '',
          nonconformity_detail: ncr.nonconformity_detail || '',
        })
      } else {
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
    }
  }, [show, utilsData, ncr])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description?.trim()) return showToast('Description is required.', 'danger')
    if (form.entity_type && !form.entity_id?.toString().trim()) return showToast('Entity UUID is required when Entity Type is selected.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        project: projectCode,
        severity: form.severity || 'major',
        description: form.description.trim(),
        nonconformity_detail: form.nonconformity_detail ? form.nonconformity_detail.trim() : null,
        standard: form.standard || null,
        rca: form.rca || null,
        linked_defect: form.linked_defect || null,
        cost_of_nonconformance: (form.cost_of_nonconformance !== '' && form.cost_of_nonconformance !== null && form.cost_of_nonconformance !== undefined)
          ? ceilTo3Decimals(form.cost_of_nonconformance)
          : null,
        entity_type: form.entity_type || null,
        entity_id: form.entity_type ? form.entity_id.toString().trim() : null,
      }

      let res
      if (ncr) {
        res = await ncrApi.update(ncr.id, payload)
        showToast('NCR updated.', 'success')
      } else {
        res = await ncrApi.create(payload)
        showToast('NCR raised.', 'success')
      }

      if (typeof onSuccess === 'function') {
        onSuccess(res?.data || res)
      }
      onHide()
    } catch (err) {
      showToast(err.message || (ncr ? 'Failed to update NCR.' : 'Failed to raise NCR.'), 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{ncr ? 'Edit NCR' : 'New NCR'}</Modal.Title>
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
                <UniversalSearchableDropdown
                  options={entityIdOptions}
                  value={form.entity_id || ''}
                  label="Entity UUID"
                  onChange={(e) => set('entity_id', e.target.value)}
                  placeholder="Select Entity"
                  disabled={!form.entity_type}
                  required={!!form.entity_type}
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  options={rcaOptions}
                  value={form.rca || ''}
                  label="Root Cause Analysis (RCA)"
                  onChange={(e) => set('rca', e.target.value)}
                  placeholder="Select RCA"
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  options={defectOptions}
                  value={form.linked_defect || ''}
                  label="Linked Defect"
                  onChange={(e) => set('linked_defect', e.target.value)}
                  placeholder="Select Defect"
                  showIcon={false}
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
                <Form.Label>
                  Description <span className="text-danger">*</span>
                </Form.Label>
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
        <ModalFooter
          onCancel={onHide}
          cancelLabel="Cancel"
          submitLabel={ncr ? 'Save Changes' : 'Raise'}
          submitting={submitting}
          submitVariant="primary"
          submitDisabled={utilsLoading}
          cancelDisabled={utilsLoading}
          className="bg-light py-2"
        />
      </Form>
    </Modal>
  )
}

export default NcrModal

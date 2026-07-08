'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { defectApi } from '../../qualityApi'

const ENTITY_TYPE_OPTIONS = [
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'scopeitem', label: 'Scope Item' },
  { value: 'scheduletask', label: 'Schedule Task' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'inspection', label: 'Inspection' },
]

const DefectModal = ({ show, onHide, companyId, projectCode, onSuccess, defect = null }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(false)

  useEffect(() => {
    if (show) {
      if (defect) {
        setForm({
          title: defect.title || '',
          description: defect.description || '',
          severity: defect.severity || 'minor',
          defect_type: defect.defect_type || 'workmanship',
          found_in: defect.found_in || 'inspection',
          reported_by: defect.reported_by || '',
          assigned_to: defect.assigned_to || '',
          found_date: defect.found_date || '',
          due_date: defect.due_date || '',
          rca: defect.rca || '',
          entity_type: defect.entity_type || '',
          entity_id: defect.entity_id || '',
        })
      } else {
        setForm({
          title: '',
          description: '',
          severity: 'minor',
          defect_type: 'workmanship',
          found_in: 'inspection',
          reported_by: '',
          assigned_to: '',
          found_date: '',
          due_date: '',
          rca: '',
          entity_type: '',
          entity_id: '',
        })
      }
    }
  }, [show, defect])

  useEffect(() => {
    if (show && projectCode) {
      setUtilsLoading(true)
      defectApi
        .utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
          }
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load options.', 'danger')
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [show, projectCode])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const severityOptions = useOpt(utilsData?.severity)
  const defectTypeOptions = useOpt(utilsData?.defect_type)
  const foundInOptions = useOpt(utilsData?.defect_found_in)
  const employeeOptions = useOpt(utilsData?.employees, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const entityIdOptions = useOpt(utilsData?.contents, 'id', 'display_name')
  const rcaOptions = useOpt(utilsData?.rca, 'id', 'content_type_name')

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')

    setSubmitting(true)
    try {
      const payload = {
        project: projectCode,
        title: form.title.trim(),
        description: form.description || '',
        severity: form.severity || 'minor',
        defect_type: form.defect_type || 'workmanship',
        found_in: form.found_in || 'inspection',
        reported_by: form.reported_by || null,
        assigned_to: form.assigned_to || null,
        found_date: form.found_date || null,
        due_date: form.due_date || null,
        rca: form.rca || null,
        entity_id: form.entity_id ? Number(form.entity_id) : null,
      }

      if (form.entity_type) {
        payload.entity_type = form.entity_type
      }

      if (defect) {
        await defectApi.update(defect.id, payload)
        showToast('Defect updated.', 'success')
      } else {
        await defectApi.create(payload)
        showToast('Defect created.', 'success')
      }

      if (onSuccess) onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save defect.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {defect ? 'Edit Defect' : 'New Defect'}
        </Modal.Title>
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
              <Col md={12}>
                <Form.Label>Title <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={form.title || ''}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="e.g. Cracked concrete slab at Zone B"
                  autoFocus
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  options={severityOptions}
                  value={form.severity || ''}
                  label="Severity"
                  onChange={(e) => set('severity', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  options={defectTypeOptions}
                  value={form.defect_type || ''}
                  label="Defect Type"
                  onChange={(e) => set('defect_type', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  options={foundInOptions}
                  value={form.found_in || ''}
                  label="Found In"
                  onChange={(e) => set('found_in', e.target.value)}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>

              <Col md={6}>
                <UniversalSearchableDropdown
                  options={employeeOptions}
                  value={form.reported_by || ''}
                  label="Reported By"
                  onChange={(e) => set('reported_by', e.target.value)}
                  placeholder="Select Employee"
                  showIcon={false}
                />
              </Col>

              <Col md={6}>
                <UniversalSearchableDropdown
                  options={employeeOptions}
                  value={form.assigned_to || ''}
                  label="Assigned To"
                  onChange={(e) => set('assigned_to', e.target.value)}
                  placeholder="Select Employee"
                  showIcon={false}
                />
              </Col>

              <Col md={6}>
                <Form.Label>Found Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.found_date || ''}
                  onChange={(e) => set('found_date', e.target.value)}
                />
              </Col>

              <Col md={6}>
                <Form.Label>Due Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.due_date || ''}
                  onChange={(e) => set('due_date', e.target.value)}
                />
              </Col>

              <Col md={12}>
                <UniversalSearchableDropdown
                  options={rcaOptions}
                  value={form.rca || ''}
                  label="Root Cause Analysis (RCA)"
                  onChange={(e) => set('rca', e.target.value)}
                  placeholder="Select RCA"
                  showIcon={false}
                />
              </Col>

              <Col md={6}>
                <UniversalSearchableDropdown
                  options={ENTITY_TYPE_OPTIONS}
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
                  label="Entity ID"
                  onChange={(e) => set('entity_id', e.target.value)}
                  placeholder="Select Entity ID"
                  showIcon={false}
                />
              </Col>

              <Col md={12}>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.description || ''}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Provide details about the defect..."
                />
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="secondary" onClick={onHide} disabled={submitting || utilsLoading}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} disabled={utilsLoading}>
            {defect ? 'Save Changes' : 'Create Item'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default DefectModal

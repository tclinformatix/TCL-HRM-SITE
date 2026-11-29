'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useMemo, useState } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const dropdownStyle = `
  .asset-dropdown-truncate .form-control > div:first-child {
    min-width: 0;
    overflow: hidden;
  }
  .asset-dropdown-truncate .text-dark {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const DEFAULT_FORM = {
  asset: '',
  assigned_from: '',
  assigned_to: '',
  location: '',
  project: '',
  operator: '',
  notes: '',
  condition: '',
}

const toNumberOrUndefined = (value) => {
  if (value === '' || value === null || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? value : parsed
}

function AssetAssignmentCreateModal({
  show,
  onHide,
  onSave,
  submitting = false,
  error = '',
  companyName = '',
  assetOptions = [],
  assetDropdown = {},
  operatorOptions = [],
  operatorDropdown = {},
  locationOptions = [],
  locationDropdown = {},
  projectOptions = [],
  projectDropdown = {},
}) {
  const [form, setForm] = useState(DEFAULT_FORM)

  useEffect(() => {
    if (!show) return
    setForm(DEFAULT_FORM)
  }, [show])


  const canSubmit = useMemo(() => Boolean(String(form.asset).trim() && String(form.operator).trim()), [form])

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await onSave({
      asset: toNumberOrUndefined(form.asset),
      operator: String(form.operator || '').trim(),
      assigned_from: form.assigned_from || undefined,
      assigned_to: form.assigned_to || undefined,
      location: toNumberOrUndefined(form.location),
      project: toNumberOrUndefined(form.project),
      notes: String(form.notes || '').trim(),
      condition: String(form.condition || '').trim() || undefined,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <style>{dropdownStyle}</style>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Create Assignment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {companyName && (
            <Row className="g-3 mb-3">
              <Col md={12}>
                <Form.Label>Company</Form.Label>
                <Form.Control type="text" value={companyName} disabled />
              </Col>
            </Row>
          )}

          {error && <div className="alert alert-danger py-2">{error}</div>}

          <Row className="g-3">
            <Col md={6} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Asset"
                required
                {...assetDropdown}
                options={assetOptions}
                value={form.asset}
                onChange={(e) => handleChange('asset', e.target.value)}
                placeholder="Select asset..."
                showIcon={false}
              />
            </Col>

            <Col md={6} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Operator"
                required
                {...operatorDropdown}
                options={operatorOptions}
                value={form.operator}
                onChange={(e) => handleChange('operator', e.target.value)}
                placeholder="Select operator..."
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Condition</Form.Label>
              <Form.Control type="text" value={form.condition} onChange={(e) => handleChange('condition', e.target.value)} />
            </Col>

            <Col md={6}>
              <Form.Label>Assigned From</Form.Label>
              <UniversalDatePicker type="date" value={form.assigned_from} onChange={(e) => handleChange('assigned_from', e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Assigned To</Form.Label>
              <UniversalDatePicker type="date" value={form.assigned_to} onChange={(e) => handleChange('assigned_to', e.target.value)} />
            </Col>

            <Col md={6} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Location"
                {...locationDropdown}
                options={locationOptions}
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="Select location..."
                showIcon={false}
                isClearable
              />
            </Col>
            <Col md={6} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Project"
                {...projectDropdown}
                options={projectOptions}
                value={form.project}
                onChange={(e) => handleChange('project', e.target.value)}
                placeholder="Select project..."
                showIcon={false}
                isClearable
              />
            </Col>

            <Col md={12}>
              <Form.Label>Notes</Form.Label>
              <Form.Control as="textarea" rows={3} value={form.notes} onChange={(e) => handleChange('notes', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || !canSubmit}>
            {submitting ? 'Saving...' : 'Create Assignment'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetAssignmentCreateModal

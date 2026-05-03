'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button, Form, Modal, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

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
  request: '',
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
  operatorOptions = [],
  locationOptions = [],
  projectOptions = [],
  requestOptions = [],
  approvedRequests = [],
}) {
  const [form, setForm] = useState(DEFAULT_FORM)

  useEffect(() => {
    if (!show) return
    setForm(DEFAULT_FORM)
  }, [show])

  // Filter requests based on selected asset
  const filteredRequestOptions = useMemo(() => {
    if (!form.asset) return requestOptions
    return requestOptions
  }, [form.asset, requestOptions])

  // Auto-fill operator when request is selected
  useEffect(() => {
    if (form.request) {
      const selectedRequest = approvedRequests.find((req) => String(req.id) === String(form.request))
      if (selectedRequest?.requester?.employee_id) {
        setForm((prev) => ({ ...prev, operator: selectedRequest.requester.employee_id }))
      }
    }
  }, [form.request, approvedRequests])

  // Create operator display options from approved requests
  const operatorDisplayOptions = useMemo(() => {
    return approvedRequests.map((req) => ({
      value: req.requester?.employee_id || '',
      label: req.requester?.employee_name || '',
    }))
  }, [approvedRequests])

  const canSubmit = useMemo(() => Boolean(String(form.asset).trim() && String(form.operator).trim() && String(form.request).trim()), [form])

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await onSave({
      asset: toNumberOrUndefined(form.asset),
      assigned_from: form.assigned_from || undefined,
      assigned_to: form.assigned_to || undefined,
      location: toNumberOrUndefined(form.location),
      project: toNumberOrUndefined(form.project),
      operator: String(form.operator || '').trim(),
      notes: String(form.notes || '').trim(),
      request: toNumberOrUndefined(form.request),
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
            <Col md={4} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Asset"
                required
                options={assetOptions}
                value={form.asset}
                onChange={(e) => handleChange('asset', e.target.value)}
                placeholder="Select asset..."
                showIcon={false}
              />
            </Col>
            <Col md={4} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Request"
                required
                options={filteredRequestOptions}
                value={form.request}
                onChange={(e) => handleChange('request', e.target.value)}
                placeholder="Select approved request..."
                showIcon={false}
              />
            </Col>
            <Col md={4} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Operator"
                required
                options={operatorDisplayOptions}
                value={form.operator}
                onChange={(e) => handleChange('operator', e.target.value)}
                placeholder="Auto-filled from request..."
                showIcon={false}
                disabled
              />
            </Col>

            <Col md={4}>
              <Form.Label>Assigned From</Form.Label>
              <Form.Control type="date" value={form.assigned_from} onChange={(e) => handleChange('assigned_from', e.target.value)} />
            </Col>
            <Col md={4}>
              <Form.Label>Assigned To</Form.Label>
              <Form.Control type="date" value={form.assigned_to} onChange={(e) => handleChange('assigned_to', e.target.value)} />
            </Col>
            <Col md={4} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Location"
                options={locationOptions}
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="Select location..."
                showIcon={false}
                isClearable
              />
            </Col>

            <Col md={4} className="asset-dropdown-truncate">
              <UniversalSearchableDropdown
                label="Project"
                options={projectOptions}
                value={form.project}
                onChange={(e) => handleChange('project', e.target.value)}
                placeholder="Select project..."
                showIcon={false}
                isClearable
              />
            </Col>
            <Col md={8}>
              <Form.Label>Notes</Form.Label>
              <Form.Control as="textarea" rows={3} value={form.notes} onChange={(e) => handleChange('notes', e.target.value)} />
            </Col>

            <Col md={12}>
              <Form.Label>Condition</Form.Label>
              <Form.Control type="text" value={form.condition} onChange={(e) => handleChange('condition', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting || !canSubmit}>
            {submitting ? 'Saving...' : 'Create Assignment'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetAssignmentCreateModal

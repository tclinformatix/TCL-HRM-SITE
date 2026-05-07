'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button, Form, Modal, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const DEFAULT_FORM = {
  assignment: '',
  reason: '',
  condition: '',
}

function AssetReturnRequestCreateModal({
  show,
  onHide,
  onSave,
  submitting = false,
  error = '',
  companyName = '',
  categoryOptions = [],
  assignments = [],
  onCategoryChange,
  loadingAssignments = false,
}) {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [selectedCategory, setSelectedCategory] = useState('')

  useEffect(() => {
    if (!show) return
    setForm(DEFAULT_FORM)
    setSelectedCategory('')
  }, [show])

  const filteredAssignmentOptions = useMemo(() => {
    return assignments.map((item) => ({
      value: String(item.pk),
      label: `${item.asset_name} (${item.asset_code}) - ${item.operator_information?.employee_full_name || ''}`,
    }))
  }, [assignments])

  const canSubmit = useMemo(
    () => Boolean(String(form.assignment).trim() && String(form.reason).trim() && String(form.condition).trim()),
    [form],
  )

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await onSave({
      assignment: Number(form.assignment),
      reason: String(form.reason || '').trim(),
      condition: String(form.condition || '').trim(),
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Create Return Request</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {companyName && (
            <div className="mb-3">
              <Form.Label>Company</Form.Label>
              <Form.Control type="text" value={companyName} disabled />
            </div>
          )}

          {error && <div className="alert alert-danger py-2">{error}</div>}

          <Row className="g-3">
            <Col md={12}>
              <UniversalSearchableDropdown
                name="modal_category_filter"
                label="Category (Filter)"
                options={categoryOptions}
                value={selectedCategory}
                onChange={(e) => {
                  const val = e.target.value
                  setSelectedCategory(val)
                  setForm((prev) => ({ ...prev, assignment: '' })) // Reset assignment when category changes
                  onCategoryChange?.(val)
                }}
                placeholder="All Categories"
                showIcon={false}
                isClearable
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                name="modal_assignment"
                label="Assignment"
                required
                options={filteredAssignmentOptions}
                value={form.assignment}
                onChange={(e) => handleChange('assignment', e.target.value)}
                placeholder={loadingAssignments ? 'Loading assignments...' : 'Select assignment...'}
                showIcon={false}
                disabled={loadingAssignments}
              />
            </Col>

            <Col md={12}>
              <Form.Label htmlFor="return_reason">Reason <span className="text-danger">*</span></Form.Label>
              <Form.Control
                id="return_reason"
                name="return_reason"
                as="textarea"
                rows={3}
                value={form.reason}
                onChange={(e) => handleChange('reason', e.target.value)}
                required
                placeholder="Enter reason for return..."
              />
            </Col>

            <Col md={12}>
              <Form.Label htmlFor="return_condition">Condition <span className="text-danger">*</span></Form.Label>
              <Form.Control
                id="return_condition"
                name="return_condition"
                type="text"
                value={form.condition}
                onChange={(e) => handleChange('condition', e.target.value)}
                required
                placeholder="Current condition of the asset..."
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting || !canSubmit}>
            {submitting ? 'Creating...' : 'Create Return Request'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetReturnRequestCreateModal

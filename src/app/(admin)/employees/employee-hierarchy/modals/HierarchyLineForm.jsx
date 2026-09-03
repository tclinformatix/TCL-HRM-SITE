'use client'

import { Alert, Col, Form, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * The reporting-line form body, shared by the create and edit modals.
 *
 * One component because the two forms are the same fields with different
 * defaults; keeping them separate is how the old page ended up with two
 * validation rules that disagreed.
 */
const HierarchyLineForm = ({
  formData,
  onChange,
  errors = {},
  employeeOptions = [],
  managerOptions = [],
  employeeField,
  managerField,
  lockEmployee = false,
}) => {
  const set = (key, value) => onChange({ ...formData, [key]: value })

  // `UniversalSearchableDropdown` calls onChange with an event-like
  // `{target: {name, value}}`, not a bare value -- the same shape a native
  // <select> gives. Unwrapping here rather than at each call site keeps the two
  // dropdowns below from drifting apart.
  const setFromEvent = (key) => (event) => set(key, event?.target?.value ?? '')

  return (
    <>
      <Alert variant="light" className="border d-flex gap-2 fs-13">
        <IconifyIcon icon="solar:info-circle-broken" className="text-info flex-shrink-0 mt-1" />
        <span>
          An employee can report to several managers &mdash; one per level. Every one of
          them becomes an approver for that employee&apos;s leave and loan requests, in
          level order. Mark the line of record as <strong>primary</strong>.
        </span>
      </Alert>

      <Row className="g-3">
        <Col md={6}>
          <Form.Label>
            Employee <span className="text-danger">*</span>
          </Form.Label>
          <UniversalSearchableDropdown
            options={employeeOptions}
            value={formData.employee}
            onChange={setFromEvent('employee')}
            placeholder={employeeField?.loading ? 'Loading employees...' : 'Select employee'}
            name="employee"
            labelKey="label"
            valueKey="value"
            disabled={lockEmployee || employeeField?.loading}
            isInvalid={!!errors.employee}
            serverSearch
            fetchOptions={employeeField?.fetchOptions}
            hasMore={employeeField?.hasMore}
            nextUrl={employeeField?.nextUrl}
          />
          {errors.employee && <div className="text-danger mt-1 small fw-semibold">{errors.employee}</div>}
        </Col>

        <Col md={6}>
          <Form.Label>Reports To</Form.Label>
          <UniversalSearchableDropdown
            options={managerOptions}
            value={formData.manager}
            onChange={setFromEvent('manager')}
            placeholder="Select manager (leave empty for none)"
            name="manager"
            labelKey="label"
            valueKey="value"
            isInvalid={!!errors.manager}
            serverSearch
            fetchOptions={managerField?.fetchOptions}
            hasMore={managerField?.hasMore}
            nextUrl={managerField?.nextUrl}
          />
          {errors.manager && <div className="text-danger mt-1 small fw-semibold">{errors.manager}</div>}
          <Form.Text className="text-muted fs-12">
            Leave empty for a top-level employee with no manager.
          </Form.Text>
        </Col>

        <Col md={4}>
          <Form.Label>
            Hierarchy Level <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            type="number"
            min={1}
            value={formData.hierarchy_level}
            onChange={(e) => set('hierarchy_level', e.target.value)}
            isInvalid={!!errors.hierarchy_level}
          />
          <Form.Text className="text-muted fs-12">
            1 is the direct line manager. Higher numbers escalate above them.
          </Form.Text>
        </Col>

        <Col md={4}>
          <Form.Label>Effective From</Form.Label>
          <UniversalDatePicker
            value={formData.effective_from}
            onChange={(value) => set('effective_from', value)}
            placeholder="Select date"
          />
        </Col>

        <Col md={4} className="d-flex flex-column justify-content-center gap-2 pt-3">
          <Form.Check
            type="switch"
            id="hierarchy-is-primary"
            label="Primary line manager"
            checked={!!formData.is_primary}
            onChange={(e) => set('is_primary', e.target.checked)}
          />
          <Form.Check
            type="switch"
            id="hierarchy-is-active"
            label="Active"
            checked={formData.is_active !== false}
            onChange={(e) => set('is_active', e.target.checked)}
          />
        </Col>
      </Row>
    </>
  )
}

export default HierarchyLineForm

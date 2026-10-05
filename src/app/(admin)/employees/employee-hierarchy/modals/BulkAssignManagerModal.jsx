'use client'

import { useEffect, useState } from 'react'
import { Alert, Badge, Col, Form, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { guideAnchor } from '@/guidance/anchor';

/**
 * Assign one manager to several employees at once.
 *
 * The batch is all-or-nothing on the server: one invalid row (a cycle, a
 * duplicate level) rejects the whole request and names the offending row, rather
 * than committing the rows before it. That is deliberate -- a half-applied
 * reorganisation is worse than none.
 */
const BulkAssignManagerModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  apiError = null,
  employeeField,
  managerField,
}) => {
  const [manager, setManager] = useState('')
  const [level, setLevel] = useState(1)
  const [isPrimary, setIsPrimary] = useState(true)
  const [selected, setSelected] = useState([])
  const [pending, setPending] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!show) return
    setManager('')
    setLevel(1)
    setIsPrimary(true)
    setSelected([])
    setPending('')
    setErrors({})
  }, [show])

  const addEmployee = (value) => {
    if (!value) return
    setPending('')
    setSelected((previous) => {
      if (previous.some((row) => row.value === value)) return previous
      const option = (employeeField?.options || []).find((o) => o.value === value)
      return [...previous, { value, label: option?.label || value }]
    })
  }

  const removeEmployee = (value) => {
    setSelected((previous) => previous.filter((row) => row.value !== value))
  }

  const handleSubmit = () => {
    const next = {}
    if (!selected.length) next.employees = 'Add at least one employee.'
    if (!level || Number(level) < 1) next.level = 'Hierarchy level must be at least 1.'
    if (manager && selected.some((row) => row.value === manager)) {
      next.manager = 'An employee cannot be their own manager. Remove them from the list.'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    onSubmit(selected.map((row) => ({
      employee_id: row.value,
      manager_id: manager || null,
      hierarchy_level: Number(level),
      is_primary: isPrimary,
    })))
  }

  return (
    <AppModal
      guideId="employee-hierarchy.bulk-assign"
      show={show}
      onHide={onHide}
      title="Bulk Assign Manager"
      size="lg"
      onSubmit={handleSubmit}
      submitLabel={`Assign${selected.length ? ` (${selected.length})` : ''}`}
      submitting={submitting}
      submitDisabled={!selected.length}
      submitIcon="solar:users-group-two-rounded-broken"
    >
      {apiError && (
        <Alert variant="danger" className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="flex-shrink-0 mt-1" />
          <span>{apiError}</span>
        </Alert>
      )}

      <Alert variant="light" className="border d-flex gap-2 fs-13">
        <IconifyIcon icon="solar:info-circle-broken" className="text-info flex-shrink-0 mt-1" />
        <span>
          Each employee&apos;s line at <strong>this level</strong> is created or replaced.
          Their other levels are left untouched, so existing secondary approvers stay in
          the chain. If any row is invalid, nothing is saved.
        </span>
      </Alert>

      <Row className="g-3">
        <Col md={6} {...guideAnchor('employee-hierarchy.bulk-assign.field.manager')}>
          <Form.Label>Manager</Form.Label>
          <UniversalSearchableDropdown
            options={managerField?.options || []}
            value={manager}
            onChange={(e) => setManager(e?.target?.value ?? '')}
            placeholder="Select manager (leave empty for none)"
            name="bulk_manager"
            labelKey="label"
            valueKey="value"
            isInvalid={!!errors.manager}
            serverSearch
            fetchOptions={managerField?.fetchOptions}
            hasMore={managerField?.hasMore}
            nextUrl={managerField?.nextUrl}
          />
          {errors.manager && <div className="text-danger mt-1 small fw-semibold">{errors.manager}</div>}
        </Col>

        <Col md={3} {...guideAnchor('employee-hierarchy.bulk-assign.field.level')}>
          <Form.Label>
            Level <span className="text-danger">*</span>
          </Form.Label>
          <Form.Control
            type="number"
            min={1}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            isInvalid={!!errors.level}
          />
          {errors.level && <div className="text-danger mt-1 small fw-semibold">{errors.level}</div>}
        </Col>

        <Col md={3} className="d-flex align-items-center pt-3" {...guideAnchor('employee-hierarchy.bulk-assign.field.primary_line')}>
          <Form.Check
            type="switch"
            id="bulk-is-primary"
            label="Primary line"
            checked={isPrimary}
            onChange={(e) => setIsPrimary(e.target.checked)}
          />
        </Col>

        <Col xs={12} {...guideAnchor('employee-hierarchy.bulk-assign.field.employees')}>
          <Form.Label>
            Employees <span className="text-danger">*</span>
          </Form.Label>
          <UniversalSearchableDropdown
            options={employeeField?.options || []}
            value={pending}
            onChange={(e) => addEmployee(e?.target?.value ?? '')}
            placeholder="Search and add employees"
            name="bulk_employees"
            labelKey="label"
            valueKey="value"
            isInvalid={!!errors.employees}
            serverSearch
            fetchOptions={employeeField?.fetchOptions}
            hasMore={employeeField?.hasMore}
            nextUrl={employeeField?.nextUrl}
          />
          {errors.employees && (
            <div className="text-danger mt-1 small fw-semibold">{errors.employees}</div>
          )}
        </Col>

        {selected.length > 0 && (
          <Col xs={12}>
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="fs-13 fw-semibold">
                Selected <Badge bg="primary">{selected.length}</Badge>
              </span>
              <AppButton variant="outline-secondary" onClick={() => setSelected([])}>
                Clear all
              </AppButton>
            </div>
            <div className="border rounded" style={{ maxHeight: 220, overflowY: 'auto' }}>
              <Table size="sm" hover className="mb-0 align-middle">
                <tbody>
                  {selected.map((row) => (
                    <tr key={row.value}>
                      <td className="fs-13">{row.label}</td>
                      <td className="text-end" style={{ width: 44 }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-link text-danger p-0"
                          aria-label={`Remove ${row.label}`}
                          onClick={() => removeEmployee(row.value)}
                        >
                          <IconifyIcon icon="solar:close-circle-broken" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Col>
        )}
      </Row>
    </AppModal>
  )
}

export default BulkAssignManagerModal

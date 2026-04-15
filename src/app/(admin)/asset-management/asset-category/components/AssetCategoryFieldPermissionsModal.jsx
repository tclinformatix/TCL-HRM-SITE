'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const DEFAULT_LEVEL = 'OPTIONAL'

const normalizeRequirements = (requirements) => {
  if (!Array.isArray(requirements)) return []

  return requirements
    .map((entry) => {
      if (typeof entry === 'string') {
        return { field: entry, requirement_level: DEFAULT_LEVEL }
      }

      if (!entry || typeof entry !== 'object') return null

      const field = entry.field || entry.asset_field || entry.field_key || entry.name
      if (!field) return null

      return {
        field,
        requirement_level: entry.requirement_level || entry.level || DEFAULT_LEVEL,
      }
    })
    .filter(Boolean)
}

const AssetCategoryFieldPermissionsModal = ({
  show,
  onHide,
  onSave,
  submitting,
  error,
  category,
  fieldChoices = {},
  requirementLevels = {},
  initialRequirements = [],
}) => {
  const [rows, setRows] = useState([{ field: '', requirement_level: DEFAULT_LEVEL }])

  const fieldOptions = useMemo(
    () =>
      Object.entries(fieldChoices).map(([value, label]) => ({
        value,
        label,
      })),
    [fieldChoices],
  )

  const levelOptions = useMemo(() => {
    if (!requirementLevels || Object.keys(requirementLevels).length === 0) {
      return [{ value: DEFAULT_LEVEL, label: 'Optional' }]
    }

    return Object.entries(requirementLevels).map(([value, label]) => ({ value, label }))
  }, [requirementLevels])

  useEffect(() => {
    if (!show) return

    const normalized = normalizeRequirements(initialRequirements)
    if (normalized.length > 0) {
      setRows(normalized)
      return
    }

    setRows([{ field: '', requirement_level: DEFAULT_LEVEL }])
  }, [show, initialRequirements])

  const setRowField = (index, key, value) => {
    setRows((prev) => prev.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)))
  }

  const addRow = () => {
    setRows((prev) => [...prev, { field: '', requirement_level: DEFAULT_LEVEL }])
  }

  const removeRow = (index) => {
    setRows((prev) => {
      if (prev.length === 1) return [{ field: '', requirement_level: DEFAULT_LEVEL }]
      return prev.filter((_, rowIndex) => rowIndex !== index)
    })
  }

  const selectedFields = useMemo(() => rows.map((row) => row.field).filter(Boolean), [rows])

  const hasDuplicateFields = useMemo(() => {
    const set = new Set()
    for (const key of selectedFields) {
      if (set.has(key)) return true
      set.add(key)
    }
    return false
  }, [selectedFields])

  const validRows = useMemo(() => rows.filter((row) => row.field), [rows])
  const canSubmit = validRows.length > 0 && !hasDuplicateFields

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canSubmit) return
    onSave(validRows)
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:settings-broken" className="me-2" />
          Set Field Permissions
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Alert variant="info" className="mb-3">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
            Configure field visibility/requirement for <strong>{category?.name || 'this category'}</strong>. Requirement level defaults to{' '}
            <strong>Optional</strong>.
          </Alert>

          {error && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {error}
            </Alert>
          )}

          {hasDuplicateFields && (
            <Alert variant="warning" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              Duplicate field selections are not allowed.
            </Alert>
          )}

          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h6 className="mb-0">Asset Field Requirements</h6>
              <small className="text-muted">Add rows one by one and choose requirement level for each field.</small>
            </div>
            <Button variant="soft-primary" onClick={addRow} type="button" disabled={submitting}>
              <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Field
            </Button>
          </div>

          <div className="border rounded p-3 bg-light-subtle">
            {rows.map((row, index) => {
              const selectedInOtherRows = selectedFields.filter((item, itemIndex) => item && rows[itemIndex].field !== row.field)

              return (
                <Row className="g-2 align-items-end mb-2" key={`${index}-${row.field || 'new'}`}>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="mb-1">Asset Field</Form.Label>
                      <Form.Select value={row.field} onChange={(event) => setRowField(index, 'field', event.target.value)} disabled={submitting}>
                        <option value="">Select a field...</option>
                        {fieldOptions.map((option) => (
                          <option
                            key={option.value}
                            value={option.value}
                            disabled={selectedInOtherRows.includes(option.value) && option.value !== row.field}>
                            {option.label}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="mb-1">Requirement Level</Form.Label>
                      <Form.Select
                        value={row.requirement_level || DEFAULT_LEVEL}
                        onChange={(event) => setRowField(index, 'requirement_level', event.target.value)}
                        disabled={submitting}>
                        {levelOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col md={2} className="d-flex">
                    <Button variant="soft-danger" type="button" onClick={() => removeRow(index)} disabled={submitting} className="w-100">
                      <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" /> Remove
                    </Button>
                  </Col>
                </Row>
              )
            })}
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Close
          </Button>
          <Button variant="primary" type="submit" disabled={!canSubmit || submitting}>
            <IconifyIcon icon="solar:diskette-broken" className="me-1" /> Save Field Permissions
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetCategoryFieldPermissionsModal

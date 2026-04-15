'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const DEFAULT_LEVEL = 'OPTIONAL'

const normalizeRequirements = (requirements, fieldChoices, requirementLevels) => {
  if (!Array.isArray(requirements)) return []

  const fieldLabelToKey = new Map(Object.entries(fieldChoices || {}).map(([key, label]) => [String(label).toLowerCase(), key]))
  const requirementLabelToKey = new Map(Object.entries(requirementLevels || {}).map(([key, label]) => [String(label).toLowerCase(), key]))

  return requirements
    .map((entry) => {
      if (typeof entry === 'string') {
        return { id: null, field: entry, requirement_level: DEFAULT_LEVEL }
      }

      if (!entry || typeof entry !== 'object') return null

      const rawField = entry.field || entry.asset_field || entry.field_key || entry.name || entry.field_name
      const field = fieldLabelToKey.get(String(rawField || '').toLowerCase()) || rawField
      if (!field) return null

      const rawLevel = entry.requirement_level || entry.level || entry.requirement || entry.asset_field_requirement_level || DEFAULT_LEVEL
      const mappedLevel = requirementLabelToKey.get(String(rawLevel).toLowerCase()) || String(rawLevel).toUpperCase()

      return {
        id: entry.id || entry.field_requirement_id || entry.requirement_id || entry.asset_field_requirement_id || null,
        field,
        requirement_level: mappedLevel || DEFAULT_LEVEL,
      }
    })
    .filter(Boolean)
}

const AssetCategoryFieldPermissionsModal = ({
  show,
  onHide,
  onSave,
  onDelete,
  onUpdateRequirement,
  submitting,
  error,
  category,
  fieldChoices = {},
  requirementLevels = {},
  initialRequirements = [],
}) => {
  const [rows, setRows] = useState([{ id: null, field: '', requirement_level: DEFAULT_LEVEL }])
  const [notice, setNotice] = useState({ show: false, message: '', type: 'success' })

  const showNotice = (message, type = 'success') => {
    setNotice({ show: true, message, type })
  }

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

    const normalized = normalizeRequirements(initialRequirements, fieldChoices, requirementLevels)
    if (normalized.length > 0) {
      setRows(normalized)
      return
    }

    setRows([{ id: null, field: '', requirement_level: DEFAULT_LEVEL }])
  }, [show, initialRequirements, fieldChoices, requirementLevels])

  useEffect(() => {
    if (!show) {
      setNotice({ show: false, message: '', type: 'success' })
      return
    }

    const timer = setTimeout(() => {
      setNotice((prev) => ({ ...prev, show: false }))
    }, 3000)

    return () => clearTimeout(timer)
  }, [notice.show, show])

  const setRowField = (index, key, value) => {
    setRows((prev) => prev.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)))
  }

  const addRowAfter = (index) => {
    setRows((prev) => {
      const next = [...prev]
      next.splice(index + 1, 0, { id: null, field: '', requirement_level: DEFAULT_LEVEL })
      return next
    })
  }

  const removeRow = (index) => {
    setRows((prev) => {
      if (prev.length === 1) return [{ id: null, field: '', requirement_level: DEFAULT_LEVEL }]
      return prev.filter((_, rowIndex) => rowIndex !== index)
    })
  }

  const handleRemove = async (index) => {
    const row = rows[index]
    if (row?.id && onDelete) {
      const ok = await onDelete(row.id)
      if (ok) {
        removeRow(index)
        showNotice('Field requirement deleted successfully.', 'success')
      }
      return
    }

    removeRow(index)
    showNotice('Row removed.', 'success')
  }

  const selectedFields = useMemo(() => rows.map((row) => row.field).filter(Boolean), [rows])

  const duplicateFieldKeys = useMemo(() => {
    const counts = new Map()
    selectedFields.forEach((key) => {
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([key]) => key)
  }, [selectedFields])

  const hasDuplicateFields = duplicateFieldKeys.length > 0

  const duplicateFieldLabels = useMemo(() => duplicateFieldKeys.map((key) => fieldChoices[key] || key).join(', '), [duplicateFieldKeys, fieldChoices])

  const validRows = useMemo(() => rows.filter((row) => row.field), [rows])
  const canSubmit = validRows.length > 0 && !hasDuplicateFields

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canSubmit) return
    onSave(validRows)
  }

  const handleAddAndSave = async (index) => {
    if (submitting || hasDuplicateFields) return

    const row = rows[index]
    if (!row?.field) return

    if (row?.id) {
      addRowAfter(index)
      showNotice('Add the next asset field below and save it.', 'info')
      return
    }

    const saveOk = await onSave([
      {
        id: row.id || null,
        field: row.field,
        requirement_level: row.requirement_level || DEFAULT_LEVEL,
      },
    ])

    if (saveOk) {
      addRowAfter(index)
      showNotice('Field requirement created successfully.', 'success')
    }
  }

  const handleRequirementLevelChange = async (index, value) => {
    const row = rows[index]
    const previousValue = row?.requirement_level || DEFAULT_LEVEL

    setRowField(index, 'requirement_level', value)

    if (!row?.id || !onUpdateRequirement) return
    if (String(previousValue) === String(value)) return

    const ok = await onUpdateRequirement({
      id: row.id,
      field: row.field,
      requirement_level: value || DEFAULT_LEVEL,
    })

    if (ok) {
      showNotice('Requirement level updated successfully.', 'success')
      return
    }

    setRowField(index, 'requirement_level', previousValue)
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:settings-broken" className="me-2" />
          Set Field Requirements
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Alert variant="info" className="mb-3">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
            Configure field requirements for <strong>{category?.name || 'this category'}</strong>. Default requirement level is{' '}
            <strong>Optional</strong>.
          </Alert>

          {error && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {error}
            </Alert>
          )}

          {notice.show && (
            <Alert variant={notice.type} className="mb-3" dismissible onClose={() => setNotice((prev) => ({ ...prev, show: false }))}>
              <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
              {notice.message}
            </Alert>
          )}

          {hasDuplicateFields && (
            <Alert variant="warning" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              Duplicate value not allowed: {duplicateFieldLabels}
            </Alert>
          )}

          <div className="mb-3">
            <h6 className="mb-0">Asset Field Requirements</h6>
            <small className="text-muted">
              Use left side for asset field and right side for requirement level. Use + beside each row to add one more.
            </small>
          </div>

          <div className="border rounded p-3 bg-light-subtle">
            {rows.map((row, index) => {
              const selectedInOtherRows = selectedFields.filter((item, itemIndex) => item && rows[itemIndex].field !== row.field)

              return (
                <Row className="g-2 align-items-end mb-2" key={`${index}-${row.field || 'new'}`}>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="mb-1">Asset Field</Form.Label>
                      <UniversalSearchableDropdown
                        className="w-100"
                        options={fieldOptions.filter((option) => !selectedInOtherRows.includes(option.value) || option.value === row.field)}
                        value={row.field}
                        onChange={(event) => setRowField(index, 'field', event.target.value)}
                        placeholder="Select a field..."
                        showIcon={false}
                        renderInPortal={false}
                        compact={false}
                        style={{ width: '100%', maxWidth: '100%' }}
                        disabled={submitting || !!row.id}
                      />
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="mb-1">Requirement Level</Form.Label>
                      <Form.Select
                        value={row.requirement_level || DEFAULT_LEVEL}
                        onChange={(event) => handleRequirementLevelChange(index, event.target.value)}
                        disabled={submitting}>
                        {levelOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col md={2} className="d-flex gap-2">
                    <Button
                      variant="soft-primary"
                      type="button"
                      onClick={() => handleAddAndSave(index)}
                      disabled={submitting || !row.field || hasDuplicateFields}
                      className="flex-fill"
                      title="Save and add next row">
                      <IconifyIcon icon="solar:add-circle-broken" />
                    </Button>
                    {(rows.length > 1 || row.id) && (
                      <Button variant="soft-danger" type="button" onClick={() => handleRemove(index)} disabled={submitting} className="flex-fill">
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" /> Remove
                      </Button>
                    )}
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
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetCategoryFieldPermissionsModal

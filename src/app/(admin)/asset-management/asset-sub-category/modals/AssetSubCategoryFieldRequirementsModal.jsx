'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Form, Modal, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const DEFAULT_LEVELS = {
  OPTIONAL: 'Optional',
  REQUIRED: 'Required',
  HIDDEN: 'Hidden',
}

const EMPTY_ROW = { field: '', requirement: 'OPTIONAL' }

const normalizeKey = (value) =>
  String(value || '')
    .trim()
    .toUpperCase()

const AssetSubCategoryFieldRequirementsModal = ({
  show,
  subCategory,
  parentCategory = null,
  onHide,
  onAddRequirement,
  onUpdateRequirement,
  fields = [],
  requirementLevels = {},
  inheritedRequirements = [],
  requirements = [],
  loading = false,
  error = '',
  can = { view: false, create: false, update: false, delete: false, auditView: false },
}) => {
  const [rows, setRows] = useState([])
  const [notices, setNotices] = useState([])
  const [savingIndex, setSavingIndex] = useState(null)
  const seededSubCategoryIdRef = useRef(null)

  const ensureTrailingEmptyRow = useCallback((list) => {
    const next = list.filter(Boolean)
    const hasEmptyRow = next.some((row) => !row?.id && !String(row?.field || '').trim())
    return hasEmptyRow ? next : [...next, EMPTY_ROW]
  }, [])

  const normalizedLevels = useMemo(() => {
    const source = Object.keys(requirementLevels).length > 0 ? requirementLevels : DEFAULT_LEVELS
    const map = {}
    Object.entries(source).forEach(([key, label]) => {
      map[normalizeKey(key)] = label
    })
    return map
  }, [requirementLevels])

  const fieldValueByLabel = useMemo(() => {
    const map = {}
    fields.forEach((f) => {
      const value = String(f?.value || f?.id || f || '').trim()
      const label = String(f?.label || f?.name || f || '').trim()
      if (value) map[value.toLowerCase()] = value
      if (label) map[label.toLowerCase()] = value || label
    })
    return map
  }, [fields])

  const normalizeRequirements = useCallback(
    (data) => {
      return data.map((item) => {
        const rawField = String(item?.field_name || item?.field || '').trim()
        const normalizedField = fieldValueByLabel[rawField.toLowerCase()] || rawField

        return {
          id: item.id,
          field: normalizedField,
          requirement: normalizeKey(item?.requirement || 'OPTIONAL') || 'OPTIONAL',
          label: rawField,
        }
      })
    },
    [fieldValueByLabel],
  )

  useEffect(() => {
    if (!show || !subCategory?.id) {
      setRows([])
      seededSubCategoryIdRef.current = null
      return
    }

    if (seededSubCategoryIdRef.current === subCategory.id) return

    seededSubCategoryIdRef.current = subCategory.id
    const normalized = normalizeRequirements(requirements)
    setRows(ensureTrailingEmptyRow(normalized))
    setNotices([])
  }, [show, subCategory?.id, requirements, normalizeRequirements, ensureTrailingEmptyRow])

  const selectedFields = useMemo(() => {
    return rows.filter((row) => !!row.field).map((row) => row.field)
  }, [rows])

  const duplicateFields = useMemo(() => {
    const counts = {}
    selectedFields.forEach((field) => {
      counts[field] = (counts[field] || 0) + 1
    })
    return Object.keys(counts).filter((field) => counts[field] > 1)
  }, [selectedFields])

  const addNotice = useCallback((message, type) => {
    const id = Date.now()
    setNotices((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setNotices((prev) => prev.filter((notice) => notice.id !== id))
    }, 3000)
  }, [])

  const updateRow = useCallback((index, updates) => {
    setRows((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], ...updates }
      return copy
    })
  }, [])

  const handleRemoveUnsavedRow = useCallback(
    (index) => {
      setRows((prev) => ensureTrailingEmptyRow(prev.filter((_, rowIndex) => rowIndex !== index)))
    },
    [ensureTrailingEmptyRow],
  )

  const handleSaveRow = useCallback(
    async (index) => {
      const row = rows[index]
      if (!row?.field) {
        addNotice('Select a field before saving.', 'danger')
        return
      }

      if (duplicateFields.includes(row.field)) {
        addNotice('This field is already selected in another custom row.', 'danger')
        return
      }

      if (!can.create) {
        addNotice('You do not have permission to create field requirements.', 'danger')
        return
      }

      setSavingIndex(index)
      try {
        const saved = await onAddRequirement({
          field_name: row.field,
          requirement: normalizeKey(row.requirement),
        })

        setRows((prev) =>
          ensureTrailingEmptyRow(
            prev.map((currentRow, currentIndex) =>
              currentIndex === index
                ? {
                    ...currentRow,
                    id: saved.id,
                    requirement: normalizeKey(saved.requirement || row.requirement),
                    label: saved.field_name || row.field,
                  }
                : currentRow,
            ),
          ),
        )

        addNotice('Requirement added.', 'success')
      } catch (err) {
        addNotice(err.message || 'Failed to add requirement.', 'danger')
      } finally {
        setSavingIndex(null)
      }
    },
    [rows, duplicateFields, onAddRequirement, addNotice, ensureTrailingEmptyRow, can.create],
  )

  const handleChangeRequirement = useCallback(
    async (index, level) => {
      const normalizedLevel = normalizeKey(level)
      const row = rows[index]

      if (!row?.id) {
        if (!can.create) {
          addNotice('You do not have permission to create field requirements.', 'danger')
          return
        }
        updateRow(index, { requirement: normalizedLevel })
        return
      }

      if (!can.update) {
        addNotice('You do not have permission to update field requirements.', 'danger')
        return
      }

      setSavingIndex(index)
      try {
        await onUpdateRequirement(row.id, { requirement: normalizedLevel })
        updateRow(index, { requirement: normalizedLevel })
        addNotice('Requirement updated.', 'success')
      } catch (err) {
        addNotice(err.message || 'Failed to update requirement.', 'danger')
      } finally {
        setSavingIndex(null)
      }
    },
    [rows, onUpdateRequirement, updateRow, addNotice, can.create, can.update],
  )

  const fieldOptions = useMemo(() => {
    return fields.map((f) => ({
      value: String(f?.value || f?.id || f),
      label: String(f?.label || f?.name || f),
    }))
  }, [fields])

  const requirementOptions = useMemo(() => {
    return Object.entries(normalizedLevels).map(([value, label]) => ({ value, label }))
  }, [normalizedLevels])

  return (
    <Modal show={show} onHide={onHide} size="xl" centered backdrop="static" dialogClassName="modal-lg">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:settings-minimalistic-broken" className="me-2" />
          Sub Category Field Requirements
          {subCategory && <small className="d-block text-muted">{subCategory.name}</small>}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {error && (
          <Alert variant="danger" className="mb-3">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
            {error}
          </Alert>
        )}

        {notices.map((notice) => (
          <Alert
            key={notice.id}
            variant={notice.type}
            className="mb-3"
            dismissible
            onClose={() => setNotices((prev) => prev.filter((n) => n.id !== notice.id))}>
            {notice.message}
          </Alert>
        ))}

        {!can.view ? (
          <Alert variant="danger" className="mb-0 text-center">
            <IconifyIcon icon="solar:lock-keyhole-broken" className="me-2" style={{ fontSize: '1.5rem' }} />
            You do not have permission to view field requirements.
          </Alert>
        ) : loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" className="me-2" />
            Loading field requirements...
          </div>
        ) : (
          <>
            <div className="mb-4">
              <h6 className="mb-2">Inherited From Category</h6>
              {parentCategory && (
                <div className="d-flex flex-wrap align-items-center gap-2 mb-3 rounded border bg-light px-3 py-2">
                  <span className="text-muted small">Source category</span>
                  <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                    {parentCategory.name || parentCategory.id || 'Category'}
                  </Badge>
                  <AppButton as={Link} href="/asset-management/asset-category" variant="outline-primary" size="sm">
                    Open category page
                  </AppButton>
                </div>
              )}
              {inheritedRequirements.length === 0 ? (
                <p className="text-muted mb-0">No inherited requirements available.</p>
              ) : (
                <Table responsive bordered className="mb-0 align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Field</th>
                      <th style={{ width: 180 }}>Requirement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inheritedRequirements.map((item) => (
                      <tr key={`inherited-${item.id}`}>
                        <td>{item.field_name || '-'}</td>
                        <td>
                          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                            {normalizedLevels[normalizeKey(item.requirement)] || item.requirement || '-'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>

            <div>
              <h6 className="mb-2">Sub Category Specific</h6>
              <p className="text-muted small mb-3">Custom rows can override inherited behavior for selected fields.</p>

              <Table responsive bordered className="align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Field</th>
                    <th style={{ width: 220 }}>Requirement</th>
                    {(can.create || can.update || can.delete || can.auditView) && <th style={{ width: 180 }}>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center text-muted py-4">
                        No custom rows.
                      </td>
                    </tr>
                  )}

                  {rows.map((row, index) => {
                    const isSaving = savingIndex === index
                    const hasDuplicate = row.field && duplicateFields.includes(row.field)
                    const canRemoveRow = !row.id && !!String(row.field || '').trim()

                    return (
                      <tr key={row.id || `new-${index}`}>
                        <td>
                          <UniversalSearchableDropdown
                            options={fieldOptions}
                            value={row.field}
                            onChange={(e) => updateRow(index, { field: e.target.value })}
                            placeholder="Select asset field..."
                            showIcon={false}
                            disabled={!!row.id || !can.create}
                          />
                          {!!row.id && <small className="text-muted">Field cannot be changed after save.</small>}
                          {hasDuplicate && <div className="text-danger small mt-1">Duplicate field in custom rows.</div>}
                        </td>

                        <td>
                          <Form.Select
                            value={normalizeKey(row.requirement) || 'OPTIONAL'}
                            onChange={(e) => handleChangeRequirement(index, e.target.value)}
                            disabled={isSaving || (row.id ? !can.update : !can.create)}>
                            {requirementOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </Form.Select>
                        </td>

                        {(can.create || can.update || can.delete || can.auditView) && (
                          <td>
                            <div className="d-flex gap-2">
                              {!row.id && can.create && (
                                <AppButton variant="soft-primary" size="sm" disabled={isSaving || !row.field} onClick={() => handleSaveRow(index)}>
                                  {isSaving ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:add-circle-broken" />}
                                </AppButton>
                              )}

                              {canRemoveRow && (
                                <AppButton
                                  variant="outline-danger"
                                  size="sm"
                                  onClick={() => handleRemoveUnsavedRow(index)}
                                  disabled={isSaving || rows.length <= 1}>
                                  <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                </AppButton>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </Table>
            </div>
          </>
        )}
      </Modal.Body>

      <Modal.Footer>
        <AppButton variant="secondary" onClick={onHide}>
          Close
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default AssetSubCategoryFieldRequirementsModal

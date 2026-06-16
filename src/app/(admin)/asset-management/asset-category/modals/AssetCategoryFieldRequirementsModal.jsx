'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Modal, Alert, Spinner, Badge } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'

const REQUIREMENT_LEVELS = {
  OPTIONAL: { label: 'Optional', color: 'secondary' },
  REQUIRED: { label: 'Required', color: 'danger' },
  HIDDEN: { label: 'Hidden', color: 'dark' },
}

const EMPTY_ROW = { field: '', requirement: 'OPTIONAL' }

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryFieldRequirementsModal = ({
  show,
  category,
  onHide,
  onAddRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
  onGetRequirementHistory,
  fields = [],
  requirements = [],
  requirementLevels = {},
  loading = false,
  error = '',
  can = { view: true, create: true, update: true, delete: true, auditView: true },
}) => {
  const [rows, setRows] = useState([])
  const [notices, setNotices] = useState([])
  const [savingIndex, setSavingIndex] = useState(null)
  const [historyLoadingIndex, setHistoryLoadingIndex] = useState(null)
  const [historyError, setHistoryError] = useTimedState('')
  const [historyData, setHistoryData] = useState(null)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const seededCategoryIdRef = useRef(null)
  const portalTargetRef = useRef(null)

  const ensureTrailingEmptyRow = useCallback((list) => {
    const next = list.filter(Boolean)
    const hasEmptyRow = next.some((row) => !row?.id && !String(row?.field || '').trim())
    return hasEmptyRow ? next : [...next, EMPTY_ROW]
  }, [])

  const formatTimestamp = useCallback((ts) => {
    if (!ts) return '—'
    const d = new Date(ts)
    if (Number.isNaN(d.getTime())) return ts
    return d.toLocaleString()
  }, [])

  const fieldValueByLabel = useMemo(() => {
    const map = {}
    fields.forEach((f) => {
      const value = String(f?.id || f?.value || f || '').trim()
      const label = String(f?.label || f?.name || f || '').trim()
      if (value) map[value.toLowerCase()] = value
      if (label) map[label.toLowerCase()] = value || label
    })
    return map
  }, [fields])

  const requirementValueByLabel = useMemo(() => {
    const source = Object.keys(requirementLevels).length > 0 ? requirementLevels : { OPTIONAL: 'Optional', REQUIRED: 'Required', HIDDEN: 'Hidden' }
    const map = {}
    Object.entries(source).forEach(([key, label]) => {
      const normalizedKey = String(key).trim()
      const normalizedLabel = String(label).trim()
      if (normalizedKey) map[normalizedKey.toLowerCase()] = normalizedKey
      if (normalizedLabel) map[normalizedLabel.toLowerCase()] = normalizedKey
    })
    return map
  }, [requirementLevels])

  // ── Normalize backend responses to consistent shape ───────────────────────
  const normalizeRequirements = useCallback(
    (data) => {
      return data.map((item) => ({
        id: item.id,
        field:
          fieldValueByLabel[
            String(item.field_name || item.field || item.asset_field || '')
              .trim()
              .toLowerCase()
          ] ||
          item.field_name ||
          item.field ||
          item.asset_field ||
          '',
        requirement:
          requirementValueByLabel[
            String(item.requirement || item.requirement_level || 'OPTIONAL')
              .trim()
              .toLowerCase()
          ] || 'OPTIONAL',
      }))
    },
    [fieldValueByLabel, requirementValueByLabel],
  )

  // ── Initialize rows when modal opens ──────────────────────────────────────
  useEffect(() => {
    if (!show || !category?.id) {
      setRows([])
      seededCategoryIdRef.current = null
      return
    }

    // Only seed once per category to avoid resetting user edits
    if (seededCategoryIdRef.current === category.id) return

    seededCategoryIdRef.current = category.id
    const normalized = normalizeRequirements(requirements)
    setRows(ensureTrailingEmptyRow(normalized))
    setNotices([])
  }, [show, category?.id, requirements, normalizeRequirements, ensureTrailingEmptyRow])

  useEffect(() => {
    if (!show) {
      setHistoryModalOpen(false)
      setHistoryData(null)
      setHistoryError('')
    }
  }, [show])

  // ── Track field selections to detect duplicates ────────────────────────────
  const selectedFields = useMemo(() => {
    return rows
      .filter((r) => !!r.field && r.field !== '')
      .map((r) => r.field)
      .filter((f, i, arr) => arr.indexOf(f) === i)
  }, [rows])

  const duplicateFields = useMemo(() => {
    const counts = {}
    rows.forEach((r) => {
      if (r.field) counts[r.field] = (counts[r.field] || 0) + 1
    })
    return Object.keys(counts).filter((f) => counts[f] > 1)
  }, [rows])

  // ── Update row ────────────────────────────────────────────────────────────
  const updateRow = useCallback((index, updates) => {
    setRows((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], ...updates }
      return updated
    })
  }, [])

  // ── Notice management ─────────────────────────────────────────────────────
  const addNotice = useCallback((message, type) => {
    const id = Date.now()
    setNotices((prev) => [...prev, { id, message, type }])
    setTimeout(() => setNotices((prev) => prev.filter((n) => n.id !== id)), 3000)
  }, [])

  // ── Delete row ────────────────────────────────────────────────────────────
  const handleDeleteRow = useCallback(
    async (index) => {
      const row = rows[index]

      if (row.id) {
        if (!can.delete) {
          addNotice('You do not have permission to delete field requirements.', 'danger')
          return
        }
        // Server delete for persisted rows
        setSavingIndex(index)
        try {
          await onDeleteRequirement(row.id)
          setRows((prev) => ensureTrailingEmptyRow(prev.filter((_, i) => i !== index)))
          addNotice('Field requirement deleted.', 'success')
        } catch (err) {
          addNotice(err.message || 'Failed to delete requirement.', 'danger')
        } finally {
          setSavingIndex(null)
        }
      } else {
        // Inline delete for new rows
        setRows((prev) => ensureTrailingEmptyRow(prev.filter((_, i) => i !== index)))
      }
    },
    [rows, onDeleteRequirement, addNotice, ensureTrailingEmptyRow, can.delete],
  )

  // ── Save and add next row ─────────────────────────────────────────────────
  const handleAddAndSave = useCallback(
    async (index) => {
      const row = rows[index]
      if (!row.field) {
        addNotice('Select a field before saving.', 'danger')
        return
      }
      if (duplicateFields.includes(row.field)) {
        addNotice('This field is already selected in another row.', 'danger')
        return
      }

      if (row.id) {
        if (!can.update) {
          addNotice('You do not have permission to update field requirements.', 'danger')
          return
        }
      } else {
        if (!can.create) {
          addNotice('You do not have permission to create field requirements.', 'danger')
          return
        }
      }

      setSavingIndex(index)
      try {
        if (row.id) {
          await onUpdateRequirement(row.id, { requirement: row.requirement })
        } else {
          const saved = await onAddRequirement({ field_name: row.field, requirement: row.requirement })
          setRows((prev) =>
            ensureTrailingEmptyRow(
              prev.map((currentRow, currentIndex) =>
                currentIndex === index
                  ? {
                      ...currentRow,
                      id: saved.id,
                      field: saved.field_name || currentRow.field,
                      requirement: saved.requirement || currentRow.requirement,
                    }
                  : currentRow,
              ),
            ),
          )
        }
        addNotice('Requirement saved.', 'success')
      } catch (err) {
        addNotice(err.message || 'Failed to save requirement.', 'danger')
      } finally {
        setSavingIndex(null)
      }
    },
    [rows, duplicateFields, onAddRequirement, onUpdateRequirement, addNotice, ensureTrailingEmptyRow, can.create, can.update],
  )

  // ── Update requirement level only after saved ─────────────────────────────
  const handleUpdateRequirement = useCallback(
    async (index, level) => {
      if (!can.update) {
        addNotice('You do not have permission to update field requirements.', 'danger')
        return
      }
      const row = rows[index]
      if (!row.id) {
        addNotice('Save the field first, then change the requirement.', 'danger')
        return
      }

      setSavingIndex(index)
      try {
        await onUpdateRequirement(row.id, { requirement: level })
        updateRow(index, { requirement: level })
        addNotice('Requirement level updated.', 'success')
      } catch (err) {
        addNotice(err.message || 'Failed to update requirement.', 'danger')
      } finally {
        setSavingIndex(null)
      }
    },
    [rows, onUpdateRequirement, updateRow, addNotice, can.update],
  )

  const handleViewHistory = useCallback(
    async (index) => {
      if (!onGetRequirementHistory) return
      const row = rows[index]
      if (!row?.id) {
        addNotice('Save the field requirement first to view history.', 'danger')
        return
      }

      setHistoryLoadingIndex(index)
      setHistoryError('')
      try {
        const history = await onGetRequirementHistory(row.id)
        setHistoryData(history)
        setHistoryModalOpen(true)
      } catch (err) {
        setHistoryError(err.message || 'Failed to load requirement history.')
      } finally {
        setHistoryLoadingIndex(null)
      }
    },
    [rows, onGetRequirementHistory, addNotice],
  )

  const fieldOptions = useMemo(() => {
    return fields.map((f) => ({
      value: f.id || f.value || f,
      label: f.label || f.name || f,
    }))
  }, [fields])

  const requirementOptions = useMemo(() => {
    // Use requirementLevels from API if available, otherwise fall back to constant
    const levels = Object.keys(requirementLevels).length > 0 ? requirementLevels : {}
    if (Object.keys(levels).length > 0) {
      // API provides dict like { "OPTIONAL": "Optional", "REQUIRED": "Required", ... }
      return Object.entries(levels).map(([key, label]) => ({
        value: key,
        label: label,
      }))
    }
    // Fallback to constant
    return Object.entries(REQUIREMENT_LEVELS).map(([key, config]) => ({
      value: key,
      label: config.label,
    }))
  }, [requirementLevels])

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <Modal show={show && !historyModalOpen} onHide={onHide} size="xl" centered backdrop="static" dialogClassName="modal-lg">
        <Modal.Header closeButton>
          <Modal.Title>
            <IconifyIcon icon="solar:settings-minimalistic-broken" className="me-2" />
            Field Requirements
            {category && <small className="d-block text-muted">{category.name}</small>}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div ref={portalTargetRef} />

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
              <Spinner animation="border" variant="primary" />
              <p className="mt-3 text-muted">Loading requirements…</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm table-hover mb-0">
                <thead className="bg-light">
                  <tr>
                    <th className="px-3 py-2">Field</th>
                    <th className="px-3 py-2">Requirement Level</th>
                    {(can.create || can.update || can.delete || can.auditView) && (
                      <th className="px-2 py-2" style={{ width: '150px' }}>
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const isDuplicate = row.field && duplicateFields.includes(row.field)
                    const isSaving = savingIndex === index
                    const isSaved = !!row.id
                    const isHistoryLoading = historyLoadingIndex === index
                    const canRemoveRow = !isSaved && !!String(row.field || '').trim() && index < rows.length - 1

                    return (
                      <tr key={index} className={isDuplicate ? 'table-warning' : ''}>
                        <td className="px-3 py-2">
                          <UniversalSearchableDropdown
                            options={fieldOptions}
                            value={row.field}
                            onChange={(e) => updateRow(index, { field: e.target.value })}
                            placeholder="Select field…"
                            compact
                            showIcon={false}
                            renderInPortal
                            portalTarget={portalTargetRef.current}
                            disabled={isSaved || !can.create}
                          />
                          {isDuplicate && (
                            <small className="d-block text-warning mt-1">
                              <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                              Duplicate field
                            </small>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {isSaved ? (
                            <UniversalSearchableDropdown
                              options={requirementOptions}
                              value={row.requirement}
                              onChange={(e) => handleUpdateRequirement(index, e.target.value)}
                              placeholder="Select level…"
                              compact
                              showIcon={false}
                              renderInPortal
                              portalTarget={portalTargetRef.current}
                              disabled={isSaving || !can.update}
                            />
                          ) : (
                            <UniversalSearchableDropdown
                              options={requirementOptions}
                              value={row.requirement}
                              onChange={(e) => updateRow(index, { requirement: e.target.value })}
                              placeholder="Select level…"
                              compact
                              showIcon={false}
                              renderInPortal
                              portalTarget={portalTargetRef.current}
                              disabled={!can.create}
                            />
                          )}
                        </td>
                        {(can.create || can.update || can.delete || can.auditView) && (
                          <td className="px-2 py-2">
                            {isSaved ? (
                              <div className="d-flex align-items-center gap-1">
                                {can.auditView && (
                                  <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    onClick={() => handleViewHistory(index)}
                                    disabled={isSaving || isHistoryLoading || !onGetRequirementHistory}
                                    title="View requirement history">
                                    {isHistoryLoading ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:history-broken" />}
                                  </AppButton>
                                )}
                                {can.delete && (
                                  <AppButton
                                    variant="soft-danger"
                                    size="sm"
                                    onClick={() => handleDeleteRow(index)}
                                    disabled={isSaving}
                                    title="Delete this requirement">
                                    {isSaving ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />}
                                  </AppButton>
                                )}
                              </div>
                            ) : (
                              <div className="d-flex align-items-center gap-1">
                                {can.create && (
                                  <AppButton
                                    variant="soft-primary"
                                    size="sm"
                                    onClick={() => handleAddAndSave(index)}
                                    disabled={isSaving || !row.field}
                                    title="Add field requirement">
                                    {isSaving ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:add-circle-broken" />}
                                  </AppButton>
                                )}
                                {canRemoveRow && (
                                  <AppButton variant="soft-danger" size="sm" onClick={() => handleDeleteRow(index)} title="Remove this row">
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                  </AppButton>
                                )}
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {historyError && (
            <Alert variant="danger" className="mt-3 mb-0">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {historyError}
            </Alert>
          )}

          {rows.length === 0 && !loading && (
            <div className="text-center py-5 text-muted">
              <IconifyIcon icon="solar:inbox-broken" className="mb-2" style={{ fontSize: '2rem' }} />
              <p>No field requirements set yet. Add one below.</p>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="secondary" onClick={onHide}>
            Close
          </AppButton>
        </Modal.Footer>
      </Modal>

      <Modal show={historyModalOpen} onHide={() => setHistoryModalOpen(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <IconifyIcon icon="solar:history-broken" className="me-2" />
            Field Requirement History
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {!historyData ? (
            <div className="text-center py-4 text-muted">No history data available.</div>
          ) : (
            <>
              <div className="d-flex flex-wrap gap-2 mb-3">
                <Badge bg="secondary">Field: {historyData.field_name || '—'}</Badge>
                <Badge bg="info">Requirement: {historyData.requirement || '—'}</Badge>
                <Badge bg="primary">Total Changes: {historyData.total_changes ?? 0}</Badge>
              </div>

              {Array.isArray(historyData.history) && historyData.history.length > 0 ? (
                <div className="d-flex flex-column gap-2">
                  {historyData.history.map((item) => (
                    <div key={item.id} className="border rounded p-3">
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <strong>{item.action_type || item.action || 'Change'}</strong>
                        <small className="text-muted">{formatTimestamp(item.timestamp)}</small>
                      </div>
                      <div className="small text-muted mb-2">
                        By: {item.performed_by || 'Unknown'}
                        {item.user_type ? ` (${item.user_type})` : ''}
                      </div>
                      <div className="mb-1">{item.summary || item.description || '—'}</div>
                      {Array.isArray(item.changes_made) && item.changes_made.length > 0 && (
                        <ul className="mb-0 ps-3">
                          {item.changes_made.map((change, idx) => (
                            <li key={`${item.id}-${idx}`}>
                              {change.display || `${change.field_name || change.field}: ${change.old_value} -> ${change.new_value}`}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted">No history entries found.</div>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="secondary" onClick={() => setHistoryModalOpen(false)}>
            Close
          </AppButton>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default AssetCategoryFieldRequirementsModal

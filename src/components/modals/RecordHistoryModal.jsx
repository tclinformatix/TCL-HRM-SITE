import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Alert, Spinner, Badge, Collapse, Button } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import formatDateText from '@/utils/formatDateText'
import ChangesTable from './ChangesTable'

// ─── Helpers ────────────────────────────────────────────────────────────────

const ACTION_CONFIG = {
  CREATE: {
    variant: 'success',
    subtleBg: 'bg-success-subtle',
    textColor: 'text-success',
    borderColor: 'border-success-subtle',
    icon: 'solar:add-circle-bold',
    label: 'Create',
  },
  UPDATE: {
    variant: 'primary',
    subtleBg: 'bg-primary-subtle',
    textColor: 'text-primary',
    borderColor: 'border-primary-subtle',
    icon: 'solar:pen-2-bold',
    label: 'Update',
  },
  DELETE: {
    variant: 'danger',
    subtleBg: 'bg-danger-subtle',
    textColor: 'text-danger',
    borderColor: 'border-danger-subtle',
    icon: 'solar:trash-bin-minimalistic-bold',
    label: 'Delete',
  },
}

const getActionConfig = (action) =>
  ACTION_CONFIG[action?.toUpperCase()] ?? {
    variant: 'secondary',
    subtleBg: 'bg-secondary-subtle',
    textColor: 'text-secondary',
    borderColor: 'border-secondary-subtle',
    icon: 'solar:history-bold',
    label: action || 'Action',
  }

const formatTimestamp = (ts) => {
  if (!ts) return '—'
  return `${formatDateText(ts)} ${formatTime(ts)}`
}

const HistoryRecord = ({ record, isExpanded, onToggle, fallbackIp }) => {
  const config = getActionConfig(record.action || record.action_type)
  const hasChanges = record.changes_made && record.changes_made.length > 0
  const ipAddress = record.ip_address || fallbackIp

  return (
    <div className="card border-0 shadow-sm rounded-3 p-3 mb-2 bg-white transition-all hover-shadow">
      {/* ── Header Row: Action Badge + Summary + Chevron ── */}
      <div
        className="d-flex justify-content-between align-items-start flex-wrap gap-2 cursor-pointer user-select-none"
        onClick={onToggle}>
        <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
          <IconifyIcon
            icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
            className="text-muted fs-14 me-1"
          />

          <Badge
            bg={config.variant}
            className="d-inline-flex align-items-center justify-content-center gap-1 px-2.5 py-1 fs-12 fw-bold text-uppercase rounded-2 lh-1">
            <IconifyIcon icon={config.icon} className="fs-13" />
            {record.action_type || config.label}
          </Badge>

          <span className="fw-bold text-dark fs-14 me-auto line-clamp-1">
            {record.summary || record.description || record.object_display}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2">
          {(hasChanges || record.changes_count > 0) && (
            <Badge bg="light" text="dark" className="border text-muted font-normal py-1 px-2 fs-11">
              <IconifyIcon icon="solar:pen-new-square-bold" className="me-1 text-primary" />
              {record.changes_count || record.changes_made?.length || 0} change
              {(record.changes_count || record.changes_made?.length) !== 1 ? 's' : ''}
            </Badge>
          )}

          <small className="text-muted d-inline-flex align-items-center gap-1 bg-light px-2 py-1 rounded border fs-12 text-nowrap">
            <IconifyIcon icon="solar:clock-circle-bold" className="text-secondary" />
            {formatTimestamp(record.timestamp || record.time)}
          </small>
        </div>
      </div>

      {/* ── Metadata Badge Pills ── */}
      <div className="d-flex flex-wrap align-items-center gap-2 mt-2 pt-1">
        {record.performed_by && (
          <span className="badge bg-light text-dark border fw-normal py-1.5 px-2.5 d-inline-flex align-items-center justify-content-center lh-1 fs-12 rounded-2">
            <IconifyIcon icon="solar:user-bold" className="text-primary fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">Performed by:</span>
            <strong className="text-dark align-middle">{record.performed_by}</strong>
          </span>
        )}

        {record.user_type && (
          <span className="badge bg-light text-dark border fw-normal py-1.5 px-2.5 d-inline-flex align-items-center justify-content-center lh-1 fs-12 rounded-2">
            <IconifyIcon icon="solar:shield-user-bold" className="text-info fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">User Type:</span>
            <strong className="text-dark align-middle">{record.user_type}</strong>
          </span>
        )}

        {ipAddress && (
          <span className="badge bg-light text-dark border fw-normal py-1.5 px-2.5 d-inline-flex align-items-center justify-content-center lh-1 fs-12 rounded-2">
            <IconifyIcon icon="solar:global-bold" className="text-secondary fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">IP Address:</span>
            <strong className="font-monospace text-dark align-middle">{ipAddress}</strong>
          </span>
        )}
      </div>

      {/* ── Collapsible Changes Body ── */}
      <Collapse in={isExpanded}>
        <div>
          <div className="mt-3 pt-2.5 border-top">
            {record.description && record.description !== record.summary && (
              <Alert variant="light" className="py-2 px-3 mb-2 border fs-13">
                <IconifyIcon icon="solar:document-text-bold" className="me-2 text-primary" />
                {record.description}
              </Alert>
            )}

            {hasChanges ? (
              <>
                <div className="small text-muted fw-semibold mb-2 d-flex align-items-center gap-1 fs-12">
                  <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-14" />
                  Recorded Field Changes ({record.changes_made.length}):
                </div>
                <ChangesTable changes={record.changes_made} />
              </>
            ) : (
              (!record.description || record.description === record.summary) && (
                <div className="text-muted fs-12 fst-italic py-1">No detailed field changes recorded.</div>
              )
            )}
          </div>
        </div>
      </Collapse>
    </div>
  )
}

// ─── Main Modal ──────────────────────────────────────────────────────────────

const RecordHistoryModal = ({ show, onHide, fetchData, modelName }) => {
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedIds, setExpandedIds] = useState(new Set())

  const hasAutoExpanded = useRef(false)

  const loadHistory = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchData()
      setHistoryData(data)
    } catch (err) {
      setError(err.message || 'Failed to load record history.')
    } finally {
      setLoading(false)
    }
  }, [fetchData])

  // Load when modal opens; reset when it closes
  useEffect(() => {
    if (show) {
      loadHistory()
    } else {
      setHistoryData(null)
      setError('')
      setExpandedIds(new Set())
      hasAutoExpanded.current = false
    }
  }, [show, loadHistory])

  // Flatten and process history records
  const records = useMemo(() => {
    if (!historyData) return []
    if (Array.isArray(historyData)) return historyData
    if (Array.isArray(historyData.history)) return historyData.history
    if (historyData.history && typeof historyData.history === 'object') {
      const flatRecords = []
      Object.keys(historyData.history).forEach((year) => {
        const months = historyData.history[year]
        if (months && typeof months === 'object' && !Array.isArray(months)) {
          Object.keys(months).forEach((month) => {
            const days = months[month]
            if (days && typeof days === 'object' && !Array.isArray(days)) {
              Object.keys(days).forEach((day) => {
                const dayRecords = days[day]
                if (Array.isArray(dayRecords)) {
                  flatRecords.push(...dayRecords)
                }
              })
            }
          })
        }
      })
      return flatRecords.sort((a, b) => {
        const timeA = a.timestamp || a.time ? new Date(a.timestamp || a.time).getTime() : 0
        const timeB = b.timestamp || b.time ? new Date(b.timestamp || b.time).getTime() : 0
        return timeB - timeA
      })
    }
    return []
  }, [historyData])

  // Auto expand latest record by default ONLY ONCE when data arrives
  useEffect(() => {
    if (show && records.length > 0 && !hasAutoExpanded.current) {
      hasAutoExpanded.current = true
      const firstKey = records[0]?.id || records[0]?.timestamp || 0
      setExpandedIds(new Set([firstKey]))
    }
  }, [show, records])

  const toggleRecord = (key) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const expandAll = () => {
    const allKeys = records.map((r, idx) => r.id || r.timestamp || idx)
    setExpandedIds(new Set(allKeys))
  }

  const collapseAll = () => {
    setExpandedIds(new Set())
  }

  const totalChanges = historyData?.total_changes ?? records.length
  const entityTitle = historyData?.work_type || historyData?.model_name || modelName || 'Record'

  const modalTitle = (
    <div className="d-flex align-items-center gap-2">
      <IconifyIcon icon="solar:history-bold" className="text-primary fs-20" />
      <span>Record History</span>
      {entityTitle && (
        <Badge bg="light" text="dark" className="border font-normal fs-12 ms-1 px-2.5 py-1">
          {entityTitle}
        </Badge>
      )}
    </div>
  )

  const handleSubmitRefresh = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    loadHistory()
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={modalTitle}
      size="xl"
      centered
      showSubmit={!loading && !!historyData}
      submitLabel="Refresh History"
      submitIcon="solar:refresh-bold"
      cancelLabel="Close"
      cancelIcon="solar:close-circle-bold"
      onSubmit={handleSubmitRefresh}
      bodyClassName="bg-light-subtle"
    >
      {/* ── KPI Summary Banner ── */}
      {historyData && !loading && (
        <div className="card border-0 shadow-sm rounded-3 p-3 mb-3 bg-white">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div className="d-flex align-items-center gap-3">
              <div>
                <small className="text-muted d-block fs-11 text-uppercase fw-semibold">Target Entity</small>
                <span className="fw-bold text-dark fs-15 d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:document-text-bold" className="text-primary" />
                  {entityTitle}
                </span>
              </div>

              <div className="border-start ps-3 ms-1">
                <small className="text-muted d-block fs-11 text-uppercase fw-semibold">Total Changes</small>
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-13 fw-bold py-1 px-2.5">
                  <IconifyIcon icon="solar:database-bold" className="me-1" />
                  {totalChanges}
                </span>
              </div>

              {historyData.created_by && (
                <div className="border-start ps-3 ms-1">
                  <small className="text-muted d-block fs-11 text-uppercase fw-semibold">Created By</small>
                  <span className="badge bg-light text-dark border fs-12 fw-normal py-1 px-2">
                    <IconifyIcon icon="solar:user-bold" className="text-primary me-1" />
                    {historyData.created_by}
                  </span>
                </div>
              )}
            </div>

            {/* Expansion Controls */}
            {records.length > 0 && (
              <div className="d-flex align-items-center gap-2">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  className="d-flex align-items-center gap-1 fs-12 px-2.5 py-1"
                  onClick={expandAll}>
                  <IconifyIcon icon="solar:alt-arrow-down-bold" className="fs-12" />
                  Expand All
                </Button>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  className="d-flex align-items-center gap-1 fs-12 px-2.5 py-1"
                  onClick={collapseAll}>
                  <IconifyIcon icon="solar:alt-arrow-up-bold" className="fs-12" />
                  Collapse All
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3 text-muted">Loading record history logs...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')} className="border-0 shadow-sm">
          <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
          {error}
        </Alert>
      )}

      {/* ── History List ── */}
      {!loading && !error && (
        <>
          {records.length === 0 ? (
            <Alert variant="info" className="border-0 shadow-sm mb-0">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
              No history records found for this entry.
            </Alert>
          ) : (
            <div>
              {records.map((record, idx) => {
                const recordKey = record.id || record.timestamp || idx
                return (
                  <HistoryRecord
                    key={recordKey}
                    record={record}
                    isExpanded={expandedIds.has(recordKey)}
                    onToggle={() => toggleRecord(recordKey)}
                    fallbackIp={historyData?.created_by_ip}
                  />
                )
              })}
            </div>
          )}
        </>
      )}
    </AppModal>
  )
}

export default RecordHistoryModal

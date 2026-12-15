import React, { useState, useEffect, useMemo, useCallback } from 'react'

import { Alert, Spinner, Badge } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryRecordCard from './history/HistoryRecordCard'
import { usePagePermissions } from '@/hooks/usePermissions'

const RecordHistoryModal = ({ show, onHide, fetchData, modelName }) => {
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedIds, setExpandedIds] = useState(new Set())

  const { hasPermission, loading: permissionLoading } = usePagePermissions(
    modelName === 'Employee' ? 'employee' : null,
    ['audit-view']
  )

  const loadHistory = useCallback(async () => {
    if (modelName === 'Employee' && !hasPermission('audit-view')) {
      setError('Permission Denied: You do not have permission to view employee history.')
      return
    }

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
  }, [fetchData, modelName, hasPermission])

  // Load when modal opens; reset when it closes
  useEffect(() => {
    if (show) {
      if (!permissionLoading) {
        loadHistory()
      }
    } else {
      setHistoryData(null)
      setError('')
      setExpandedIds(new Set())
    }
  }, [show, loadHistory, permissionLoading])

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
    <div className="d-flex align-items-center gap-2 flex-wrap min-w-0">
      <IconifyIcon icon="solar:history-bold" className="text-primary fs-20 flex-shrink-0" />
      <span>Record Audit History</span>
      {(modelName || historyData?.model_name) && (
        <Badge bg="secondary-subtle" text="secondary" className="border font-normal fs-12 px-2 py-1 text-truncate" style={{ maxWidth: '100%' }}>
          {modelName || historyData?.model_name}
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
      bodyClassName="history-modal-body bg-light-subtle"
    >

      {/* ── Clean Summary Bar ── */}
      {historyData && !loading && (
        <div className="hm-summary-bar mb-3 p-2.5 px-3 rounded-3 border bg-body-tertiary">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div className="d-flex align-items-center gap-3 gap-md-4 flex-wrap">
              <div className="d-flex align-items-center gap-1.5">
                <span className="text-muted fs-12 text-uppercase fw-semibold">Target Entity:</span>
                <span className="fw-semibold fs-13 text-body">{entityTitle}</span>
              </div>
              <div className="d-flex align-items-center gap-1.5">
                <span className="text-muted fs-12 text-uppercase fw-semibold">Changes:</span>
                <Badge bg="secondary-subtle" text="secondary" className="border fs-12 fw-medium">
                  {totalChanges}
                </Badge>
              </div>
              {historyData.created_by && (
                <div className="d-flex align-items-center gap-1.5">
                  <span className="text-muted fs-12 text-uppercase fw-semibold">Created By:</span>
                  <span className="fw-semibold fs-13 text-body d-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:user-circle-bold" className="text-muted fs-15" />
                    {historyData.created_by}
                  </span>
                </div>
              )}
            </div>

            {records.length > 0 && (
              <div className="d-flex flex-wrap align-items-center gap-1.5 ms-sm-auto">
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  icon="solar:alt-arrow-down-bold"
                  className="fs-12 px-2.5 py-1"
                  style={{ height: 'auto' }}
                  onClick={expandAll}>
                  Expand All
                </AppButton>
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  icon="solar:alt-arrow-up-bold"
                  className="fs-12 px-2.5 py-1"
                  style={{ height: 'auto' }}
                  onClick={collapseAll}>
                  Collapse All
                </AppButton>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading State */}
      {(loading || permissionLoading) && (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3 text-muted">
            {permissionLoading ? 'Verifying permissions...' : 'Loading record history logs...'}
          </p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')} className="border-0 shadow-sm">
          <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
          {error}
        </Alert>
      )}

      {/* ── Timeline History List ── */}
      {!loading && !permissionLoading && !error && (
        <>
          {records.length === 0 ? (
            <Alert variant="info" className="border-0 shadow-sm mb-0">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
              No history records found for this entry.
            </Alert>
          ) : (
            <div className="hm-timeline">
              <div className="hm-timeline-line" />
              {records.map((record, idx) => {
                const recordKey = record.id || record.timestamp || idx
                return (
                  <HistoryRecordCard
                    key={recordKey}
                    record={record}
                    isExpanded={expandedIds.has(recordKey)}
                    onToggle={() => toggleRecord(recordKey)}
                    fallbackIp={historyData?.created_by_ip}
                    index={idx}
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

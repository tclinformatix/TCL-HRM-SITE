import { useState, useEffect, useMemo, useCallback } from 'react'
import { Alert, Spinner, Badge, Button, Row, Col } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryRecordCard from './history/HistoryRecordCard'
import { usePagePermissions } from '@/hooks/usePermissions'

const RecordHistoryModal = ({ show, onHide, fetchData, modelName }) => {
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedIds, setExpandedIds] = useState(new Set())

  const { hasPermission, loading: permissionLoading } = usePagePermissions(
    modelName === 'Employee' ? 'employee-personal-information' : null,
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
      <span className="text-nowrap">Record History</span>
      {(modelName || historyData?.model_name) && (
        <Badge bg="secondary-subtle" text="secondary" className="border font-normal fs-12 ms-1 px-2.5 py-1 text-nowrap">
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

      {/* ── Premium KPI Summary Banner ── */}
      {historyData && !loading && (
        <div
          className="hm-summary-banner"
          style={{
            background: 'linear-gradient(135deg, rgba(109, 68, 214, 0.06) 0%, rgba(59, 130, 246, 0.04) 50%, rgba(139, 103, 232, 0.03) 100%)',
            border: '1px solid rgba(109, 68, 214, 0.12)',
            borderRadius: 16,
            padding: '20px 24px',
            marginBottom: 20,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Decorative top gradient bar */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: 'linear-gradient(90deg, #6d44d6, #3b82f6, #8b67e8, transparent)',
            borderRadius: '16px 16px 0 0',
          }} />

          <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
            <div className="d-flex align-items-start gap-3 flex-grow-1 min-w-0 flex-wrap">
              {/* Entity info card */}
              <div
                style={{
                  background: 'rgba(109, 68, 214, 0.08)',
                  borderRadius: 12,
                  padding: '14px 18px',
                  minWidth: 180,
                  border: '1px solid rgba(109, 68, 214, 0.10)',
                }}
              >
                <div className="d-flex align-items-center gap-2 mb-1">
                  <IconifyIcon icon="solar:server-square-cloud-bold" style={{ color: '#6d44d6', fontSize: 16 }} />
                  <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6d44d6', opacity: 0.8 }}>
                    Target Entity
                  </span>
                </div>
                <span className="text-body fw-semibold" style={{ fontSize: 14 }}>
                  {entityTitle}
                </span>
              </div>

              {/* Stats row */}
              <div className="d-flex align-items-stretch gap-2 flex-wrap">
                {/* Total changes stat */}
                <div
                  style={{
                    background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.10), rgba(59, 130, 246, 0.04))',
                    borderRadius: 12,
                    padding: '14px 18px',
                    border: '1px solid rgba(59, 130, 246, 0.12)',
                    minWidth: 100,
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#3b82f6', opacity: 0.8, marginBottom: 4 }}>
                    Changes
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#3b82f6', lineHeight: 1 }}>
                    {totalChanges}
                  </div>
                </div>

                {/* Created by stat */}
                {historyData.created_by && (
                  <div
                    style={{
                      background: 'linear-gradient(135deg, rgba(139, 103, 232, 0.08), rgba(139, 103, 232, 0.03))',
                      borderRadius: 12,
                      padding: '14px 18px',
                      border: '1px solid rgba(139, 103, 232, 0.10)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8b67e8', opacity: 0.8, marginBottom: 4 }}>
                      Created By
                    </div>
                    <div className="d-flex align-items-center" style={{ gap: 6 }}>
                      <div
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #8b67e8, #6d44d6)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <IconifyIcon icon="solar:user-bold" style={{ color: '#fff', fontSize: 11 }} />
                      </div>
                      <span className="text-body fw-semibold" style={{ fontSize: 13 }}>
                        {historyData.created_by}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Expand/Collapse controls */}
            {records.length > 0 && (
              <div className="d-flex align-items-center gap-2 mt-auto">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  className="d-flex align-items-center gap-1 fs-12 px-2.5 py-1"
                  style={{ borderRadius: 8 }}
                  onClick={expandAll}>
                  <IconifyIcon icon="solar:alt-arrow-down-bold" className="fs-12" />
                  Expand All
                </Button>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  className="d-flex align-items-center gap-1 fs-12 px-2.5 py-1"
                  style={{ borderRadius: 8 }}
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
            <div className="hm-timeline" style={{ position: 'relative', paddingLeft: 28 }}>
              {/* Timeline vertical line */}
              <div
                style={{
                  position: 'absolute',
                  left: 11,
                  top: 8,
                  bottom: 8,
                  width: 2,
                  background: 'linear-gradient(180deg, rgba(109, 68, 214, 0.3), rgba(109, 68, 214, 0.08), transparent)',
                  borderRadius: 2,
                }}
              />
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

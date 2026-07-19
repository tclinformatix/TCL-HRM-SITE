import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Modal, Alert, Spinner, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryFilterCard from './history/HistoryFilterCard'
import HistoryTree from './history/HistoryTree'

const HistoryViewModal = ({ show, onHide, fetchData }) => {
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedKeys, setExpandedKeys] = useState(new Set())
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const isInitialMount = useRef(true)

  const loadHistoryData = useCallback(
    async (fsStart, fsEnd, fsSearch) => {
      setLoading(true)
      setError('')

      const targetStart = fsStart !== undefined ? fsStart : startDate
      const targetEnd = fsEnd !== undefined ? fsEnd : endDate
      const targetSearch = fsSearch !== undefined ? fsSearch : searchQuery

      const originalFetch = window.fetch
      window.fetch = async (input, init) => {
        let url = typeof input === 'string' ? input : input?.url
        if (
          url &&
          (url.includes('/history') ||
            url.includes('-history') ||
            url.includes('/audit') ||
            url.includes('model-history'))
        ) {
          const urlObj = new URL(url, window.location.origin)
          if (targetStart) {
            urlObj.searchParams.set('start_date', targetStart)
          }
          if (targetEnd) {
            urlObj.searchParams.set('end_date', targetEnd)
          }
          if (targetSearch) {
            urlObj.searchParams.set('search', targetSearch)
          }
          url = urlObj.toString()
          if (typeof input === 'string') {
            input = url
          } else if (input) {
            input = new Request(url, input)
          }
        }
        return originalFetch(input, init)
      }

      try {
        const data = await fetchData()
        setHistoryData(data)
      } catch (err) {
        setError(err.message || 'Failed to load history data')
      } finally {
        window.fetch = originalFetch
        setLoading(false)
      }
    },
    [fetchData, startDate, endDate, searchQuery]
  )

  // Real-time client-side filter computation
  const filteredHistoryData = useMemo(() => {
    if (!historyData?.history) return null

    const filtered = {}
    let totalChanges = 0
    const affectedInstances = new Set()

    const checkSearchMatch = (record) => {
      if (!searchQuery) return true
      const q = searchQuery.toLowerCase().trim()
      if (record.performed_by?.toLowerCase().includes(q)) return true
      if (record.action?.toLowerCase().includes(q)) return true
      if (record.action_display?.toLowerCase().includes(q)) return true
      if (record.summary?.toLowerCase().includes(q)) return true
      if (record.ip_address?.toLowerCase().includes(q)) return true
      if (record.user_type?.toLowerCase().includes(q)) return true
      if (record.changes_made && record.changes_made.length > 0) {
        for (const change of record.changes_made) {
          if (change.field_name?.toLowerCase().includes(q)) return true
          if (change.old_value?.toLowerCase().includes(q)) return true
          if (change.new_value?.toLowerCase().includes(q)) return true
          if (change.display?.toLowerCase().includes(q)) return true
        }
      }
      return false
    }

    const checkDateMatch = (record) => {
      if (!record.timestamp) return true
      const recordDateStr = record.timestamp.split('T')[0] // 'YYYY-MM-DD'
      if (startDate && recordDateStr < startDate) return false
      if (endDate && recordDateStr > endDate) return false
      return true
    }

    Object.entries(historyData.history).forEach(([year, months]) => {
      const yearFiltered = {}
      Object.entries(months).forEach(([month, days]) => {
        const monthFiltered = {}
        Object.entries(days).forEach(([day, records]) => {
          const dayFiltered = records.filter((rec) => {
            return checkDateMatch(rec) && checkSearchMatch(rec)
          })
          if (dayFiltered.length > 0) {
            monthFiltered[day] = dayFiltered
            totalChanges += dayFiltered.length
            dayFiltered.forEach((rec) => affectedInstances.add(rec.object_id))
          }
        })
        if (Object.keys(monthFiltered).length > 0) {
          yearFiltered[month] = monthFiltered
        }
      })
      if (Object.keys(yearFiltered).length > 0) {
        filtered[year] = yearFiltered
      }
    })

    return {
      ...historyData,
      total_changes: totalChanges,
      total_instances_affected: affectedInstances.size,
      history: filtered,
    }
  }, [historyData, startDate, endDate, searchQuery])

  // Trigger backend fetch when active filters change (only if show is true)
  useEffect(() => {
    if (show) {
      const delay = isInitialMount.current ? 0 : 500
      isInitialMount.current = false

      const timer = setTimeout(() => {
        loadHistoryData(startDate, endDate, searchQuery)
      }, delay)
      return () => clearTimeout(timer)
    } else {
      isInitialMount.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, startDate, endDate, searchQuery])

  useEffect(() => {
    // Reset state when modal closes
    if (!show) {
      setHistoryData(null)
      setError('')
      setExpandedKeys(new Set())
      setStartDate('')
      setEndDate('')
      setSearchQuery('')
    }
  }, [show])

  // Auto-expand latest year, month, and day by default when data arrives
  useEffect(() => {
    if (filteredHistoryData?.history && expandedKeys.size === 0) {
      const years = Object.keys(filteredHistoryData.history).sort((a, b) => b - a)
      if (years.length > 0) {
        const latestYear = years[0]
        const monthMap = filteredHistoryData.history[latestYear]
        const monthKeys = Object.keys(monthMap)
        const defaultKeys = new Set([latestYear])
        if (monthKeys.length > 0) {
          const latestMonth = monthKeys[0]
          const monthKey = `${latestYear}-${latestMonth}`
          defaultKeys.add(monthKey)
          const dayMap = monthMap[latestMonth]
          const dayKeys = Object.keys(dayMap).sort((a, b) => b - a)
          if (dayKeys.length > 0) {
            const latestDay = dayKeys[0]
            defaultKeys.add(`${monthKey}-${latestDay}`)
          }
        }
        setExpandedKeys(defaultKeys)
      }
    }
  }, [filteredHistoryData, expandedKeys.size])

  const handleResetFilters = () => {
    setStartDate('')
    setEndDate('')
    setSearchQuery('')
  }

  const toggleExpand = (key) => {
    setExpandedKeys((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(key)) {
        newSet.delete(key)
      } else {
        newSet.add(key)
      }
      return newSet
    })
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:history-bold" className="me-2" />
          History - {filteredHistoryData?.model_name || 'Records'}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* Summary Section */}
        {filteredHistoryData && !loading && (
          <Alert variant="light" className="mb-3 border">
            <div className="d-flex justify-content-between align-items-center flex-wrap">
              <div>
                <IconifyIcon icon="solar:document-text-bold" className="me-2" />
                <strong>Model:</strong> {filteredHistoryData.model_name}
              </div>
              <div className="mt-2 mt-md-0">
                <Badge bg="primary" className="me-2">
                  <IconifyIcon icon="solar:database-bold" className="" />
                  {filteredHistoryData.total_changes || 0} Total Changes
                </Badge>
                <Badge bg="info">
                  <IconifyIcon icon="solar:layers-minimalistic-bold" className="" />
                  {filteredHistoryData.total_instances_affected || 0} Instances Affected
                </Badge>
              </div>
            </div>
          </Alert>
        )}

        {/* Filters Section */}
        <HistoryFilterCard
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          handleResetFilters={handleResetFilters}
          loading={loading}
        />

        {/* Loading State */}
        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="mt-3 text-muted">Loading history data...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')}>
            <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
            {error}
          </Alert>
        )}

        {/* History Tree */}
        {!loading && !error && (
          <HistoryTree
            filteredHistoryData={filteredHistoryData}
            expandedKeys={expandedKeys}
            toggleExpand={toggleExpand}
          />
        )}

        {/* Helper Info */}
        {!loading && !error && filteredHistoryData && (
          <Alert variant="info" className="mb-0 mt-3">
            <div className="d-flex align-items-start">
              <IconifyIcon icon="solar:info-circle-bold" className="me-2 mt-1" />
              <div>
                <strong>Tips:</strong>
                <ul className="mb-0 mt-1" style={{ fontSize: '0.9rem' }}>
                  <li>Click on any year, month, or date to expand/collapse records</li>
                  <li>Records are organized chronologically with the most recent first</li>
                  <li>Each record shows the action type, performer, and detailed changes</li>
                </ul>
              </div>
            </div>
          </Alert>
        )}
      </Modal.Body>

      <Modal.Footer>
        <AppButton variant="outline-secondary" onClick={onHide}>
          <IconifyIcon icon="solar:close-circle-bold" className="" />
          Close
        </AppButton>
        {!loading && filteredHistoryData && (
          <AppButton variant="primary" onClick={() => loadHistoryData(startDate, endDate, searchQuery)}>
            <IconifyIcon icon="solar:refresh-bold" className="" />
            Refresh
          </AppButton>
        )}
      </Modal.Footer>
    </Modal>
  )
}

export default HistoryViewModal

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Alert, Spinner, Badge, Button } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryFilterCard from './history/HistoryFilterCard'
import HistoryTree from './history/HistoryTree'
import PaginationBar from '@/components/table/PaginationBar'

// Helper to extract the core history root from response data
const getHistoryRoot = (data) => {
  if (!data) return null
  if ('results' in data && data.results) {
    if (Array.isArray(data.results)) {
      return data.results[0] || null
    }
    return data.results
  }
  return data
}

const HistoryViewModal = ({ show, onHide, fetchData, modelName }) => {
  const [historyData, setHistoryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedKeys, setExpandedKeys] = useState(new Set())
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')
  const [currentPage, setCurrentPage] = useState(1)
  const [isExpandedMode, setIsExpandedMode] = useState(false)

  const isInitialMount = useRef(true)

  // Lazy loading states
  const [lazyTreeData, setLazyTreeData] = useState({
    years: [],
    months: {},
    dates: {},
    audits: {},
  })
  const [loadingNodes, setLoadingNodes] = useState(new Set())
  const [lazyMetrics, setLazyMetrics] = useState({
    totalChanges: null,
    totalInstancesAffected: null,
  })

  const isLazy = useMemo(() => {
    if (isExpandedMode) return false
    const root = getHistoryRoot(historyData)
    return !!(root && (root.level === 'year' || 'years' in root))
  }, [historyData, isExpandedMode])

  const loadHistoryData = useCallback(
    async (fsStart, fsEnd, fsSearch, fsPage, fsExpand) => {
      setLoading(true)
      setError('')

      const targetStart = fsStart !== undefined ? fsStart : startDate
      const targetEnd = fsEnd !== undefined ? fsEnd : endDate
      const targetSearch = fsSearch !== undefined ? fsSearch : searchQuery
      const targetPage = fsPage !== undefined ? fsPage : currentPage
      const targetExpand = fsExpand !== undefined ? fsExpand : isExpandedMode

      const originalFetch = window.fetch
      window.fetch = async (input, init) => {
        let url = typeof input === 'string' ? input : input?.url
        const isHistoryUrl = url && (
          url.toLowerCase().includes('history') ||
          url.toLowerCase().includes('audit')
        )
        if (isHistoryUrl) {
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
          if (targetPage) {
            urlObj.searchParams.set('page', String(targetPage))
          }
          if (targetExpand) {
            urlObj.searchParams.set('expand_all', 'true')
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
        const root = getHistoryRoot(data)
        if (root && (root.level === 'year' || 'years' in root) && !targetExpand) {
          setLazyTreeData({
            years: root.years || [],
            months: {},
            dates: {},
            audits: {},
          })
          setLazyMetrics({
            totalChanges: null,
            totalInstancesAffected: null,
          })
        }
      } catch (err) {
        setError(err.message || 'Failed to load history data')
      } finally {
        window.fetch = originalFetch
        setLoading(false)
      }
    },
    [fetchData, startDate, endDate, searchQuery, currentPage, isExpandedMode]
  )

  // Sub-data fetch helper with dynamic url parameters interception
  const fetchHistorySubData = useCallback(
    async ({ year, month, date }) => {
      const originalFetch = window.fetch
      window.fetch = async (input, init) => {
        let url = typeof input === 'string' ? input : input?.url
        const isHistoryUrl = url && (
          url.toLowerCase().includes('history') ||
          url.toLowerCase().includes('audit')
        )
        if (isHistoryUrl) {
          const urlObj = new URL(url, window.location.origin)
          if (startDate) urlObj.searchParams.set('start_date', startDate)
          if (endDate) urlObj.searchParams.set('end_date', endDate)
          if (searchQuery) urlObj.searchParams.set('search', searchQuery)
          if (currentPage) urlObj.searchParams.set('page', String(currentPage))

          if (year !== undefined) urlObj.searchParams.set('year', String(year))
          if (month !== undefined) urlObj.searchParams.set('month', String(month))
          if (date !== undefined) urlObj.searchParams.set('date', String(date))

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
        return await fetchData()
      } finally {
        window.fetch = originalFetch
      }
    },
    [fetchData, startDate, endDate, searchQuery, currentPage]
  )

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

  // Lazy tree load-on-expand actions
  const onExpandYear = async (year) => {
    if (expandedKeys.has(year)) {
      toggleExpand(year)
      return
    }

    if (lazyTreeData.months[year]) {
      toggleExpand(year)
      return
    }

    setLoadingNodes((prev) => {
      const next = new Set(prev)
      next.add(year)
      return next
    })

    try {
      const res = await fetchHistorySubData({ year })
      if (res && res.months) {
        setLazyTreeData((prev) => ({
          ...prev,
          months: {
            ...prev.months,
            [year]: res.months,
          },
        }))
      }
      toggleExpand(year)
    } catch (err) {
      setError(err.message || `Failed to load months for ${year}`)
    } finally {
      setLoadingNodes((prev) => {
        const next = new Set(prev)
        next.delete(year)
        return next
      })
    }
  }

  const onExpandMonth = async (year, monthNum, monthName) => {
    const monthKey = `${year}-${monthNum}`
    if (expandedKeys.has(monthKey)) {
      toggleExpand(monthKey)
      return
    }

    if (lazyTreeData.dates[monthKey]) {
      toggleExpand(monthKey)
      return
    }

    setLoadingNodes((prev) => {
      const next = new Set(prev)
      next.add(monthKey)
      return next
    })

    try {
      const res = await fetchHistorySubData({ year, month: monthNum })
      if (res && res.dates) {
        setLazyTreeData((prev) => ({
          ...prev,
          dates: {
            ...prev.dates,
            [monthKey]: res.dates,
          },
        }))
      }
      toggleExpand(monthKey)
    } catch (err) {
      setError(err.message || `Failed to load dates for ${monthName} ${year}`)
    } finally {
      setLoadingNodes((prev) => {
        const next = new Set(prev)
        next.delete(monthKey)
        return next
      })
    }
  }

  const onExpandDate = async (year, monthNum, dateNum) => {
    const dateKey = `${year}-${monthNum}-${dateNum}`
    if (expandedKeys.has(dateKey)) {
      toggleExpand(dateKey)
      return
    }

    if (lazyTreeData.audits[dateKey]) {
      toggleExpand(dateKey)
      return
    }

    setLoadingNodes((prev) => {
      const next = new Set(prev)
      next.add(dateKey)
      return next
    })

    try {
      const res = await fetchHistorySubData({ year, month: monthNum, date: dateNum })
      if (res && res.history) {
        setLazyTreeData((prev) => ({
          ...prev,
          audits: {
            ...prev.audits,
            [dateKey]: res.history,
          },
        }))
        if (res.total_changes !== undefined) {
          setLazyMetrics({
            totalChanges: res.total_changes,
            totalInstancesAffected: res.total_instances_affected,
          })
        }
      }
      toggleExpand(dateKey)
    } catch (err) {
      setError(err.message || `Failed to load audit history for date ${dateNum}`)
    } finally {
      setLoadingNodes((prev) => {
        const next = new Set(prev)
        next.delete(dateKey)
        return next
      })
    }
  }

  // Real-time client-side filter computation
  const filteredHistoryData = useMemo(() => {
    if (!historyData) return null

    const root = getHistoryRoot(historyData)
    if (!root) return null

    if (isLazy) {
      return {
        model_name: root.model_name || historyData.model_name,
        total_changes: lazyMetrics.totalChanges,
        total_instances_affected: lazyMetrics.totalInstancesAffected,
        history: null,
      }
    }

    const isPaginated = 'results' in historyData
    const historyRoot = root

    let historyObj = null
    if (historyRoot?.years && Array.isArray(historyRoot.years)) {
      historyObj = {}
      historyRoot.years.forEach((y) => {
        const yearStr = String(y.year)
        historyObj[yearStr] = {}
        if (y.months && Array.isArray(y.months)) {
          y.months.forEach((m) => {
            const monthName = m.month_name
            historyObj[yearStr][monthName] = {}
            if (m.dates && Array.isArray(m.dates)) {
              m.dates.forEach((d) => {
                const dayStr = String(d.date)
                historyObj[yearStr][monthName][dayStr] = d.history || []
              })
            }
          })
        }
      })
    } else {
      historyObj = historyRoot?.history
    }

    if (!historyObj) return null

    const filtered = {}
    let totalChanges = 0
    const affectedInstances = new Set()

    const checkSearchMatch = (record) => {
      if (actionFilter && actionFilter !== 'ALL') {
        if (record.action?.toUpperCase() !== actionFilter) return false
      }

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

    Object.entries(historyObj).forEach(([year, months]) => {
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
            dayFiltered.forEach((rec) => affectedInstances.add(rec.object_id || rec.record_id))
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
      model_name: historyRoot.model_name || historyData.model_name,
      total_changes: isPaginated ? (historyData.count ?? historyRoot.total_changes) : totalChanges,
      total_instances_affected: isPaginated ? (historyRoot.total_records_affected ?? historyRoot.total_instances_affected) : affectedInstances.size,
      history: filtered,
    }
  }, [historyData, isLazy, lazyMetrics, startDate, endDate, searchQuery, actionFilter])

  const paginationInfo = useMemo(() => {
    if (!historyData || !('results' in historyData)) return null
    return {
      currentPage: historyData.current_page || 1,
      totalPage: historyData.total_pages || 1,
      previousPage: historyData.previous ? (historyData.current_page - 1) : null,
      nextPage: historyData.next ? (historyData.current_page + 1) : null,
    }
  }, [historyData])

  // Trigger backend fetch when active filters change (only if show is true)
  useEffect(() => {
    if (show) {
      const delay = isInitialMount.current ? 0 : 500
      isInitialMount.current = false

      const timer = setTimeout(() => {
        setCurrentPage(1)
        loadHistoryData(startDate, endDate, searchQuery, 1)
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
      setActionFilter('ALL')
      setCurrentPage(1)
      setIsExpandedMode(false)
      setLazyTreeData({
        years: [],
        months: {},
        dates: {},
        audits: {},
      })
      setLoadingNodes(new Set())
      setLazyMetrics({
        totalChanges: null,
        totalInstancesAffected: null,
      })
    }
  }, [show])

  // Automatically expand all keys when expanded version of history data is loaded
  useEffect(() => {
    if (isExpandedMode && filteredHistoryData?.history) {
      const keys = new Set()
      Object.entries(filteredHistoryData.history).forEach(([year, months]) => {
        keys.add(year)
        Object.entries(months).forEach(([month, days]) => {
          const monthKey = `${year}-${month}`
          keys.add(monthKey)
          Object.keys(days).forEach((day) => {
            keys.add(`${monthKey}-${day}`)
          })
        })
      })
      setExpandedKeys(keys)
    }
  }, [filteredHistoryData, isExpandedMode])

  const handleResetFilters = () => {
    setStartDate('')
    setEndDate('')
    setSearchQuery('')
    setActionFilter('ALL')
    setCurrentPage(1)
    setIsExpandedMode(false)
  }

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
    loadHistoryData(startDate, endDate, searchQuery, newPage)
  }

  const handleExpandAll = () => {
    if (isLazy) {
      setIsExpandedMode(true)
      loadHistoryData(startDate, endDate, searchQuery, currentPage, true)
    } else {
      if (!filteredHistoryData?.history) return
      const keys = new Set()
      Object.entries(filteredHistoryData.history).forEach(([year, months]) => {
        keys.add(year)
        Object.entries(months).forEach(([month, days]) => {
          const monthKey = `${year}-${month}`
          keys.add(monthKey)
          Object.keys(days).forEach((day) => {
            keys.add(`${monthKey}-${day}`)
          })
        })
      })
      setExpandedKeys(keys)
    }
  }

  const handleCollapseAll = () => {
    setExpandedKeys(new Set())
  }

  const modalTitle = (
    <div className="d-flex align-items-center gap-2">
      <IconifyIcon icon="solar:history-bold" className="text-primary fs-20" />
      <span>Audit Trail History</span>
      {(modelName || filteredHistoryData?.model_name) && (
        <Badge bg="secondary-subtle" text="secondary" className="border font-normal fs-12 ms-1 px-2.5 py-1">
          {modelName || filteredHistoryData.model_name}
        </Badge>
      )}
    </div>
  )

  const handleSubmitRefresh = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    loadHistoryData(startDate, endDate, searchQuery, currentPage)
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={modalTitle}
      size="xl"
      centered
      showSubmit={!loading && !!filteredHistoryData}
      submitLabel="Refresh History"
      submitIcon="solar:refresh-bold"
      cancelLabel="Close"
      cancelIcon="solar:close-circle-bold"
      onSubmit={handleSubmitRefresh}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .history-card {
            background-color: var(--bs-card-bg) !important;
            border: 1px solid var(--bs-border-color) !important;
        }
        .history-filter-card {
            background-color: var(--bs-card-bg) !important;
            border: 1px solid var(--bs-border-color) !important;
        }
        html[data-bs-theme='dark'] .btn-outline-secondary {
            border-color: #475569 !important;
            color: #cbd5e1 !important;
        }
        html[data-bs-theme='dark'] .btn-outline-secondary:hover {
            border-color: #64748b !important;
            background-color: rgba(255, 255, 255, 0.05) !important;
            color: #f8fafc !important;
        }
      `
        }}
      />

      {/* Metric Summary Header Banner */}
      {filteredHistoryData && !loading && (
        <div className="card shadow-sm rounded-3 p-3 mb-3 history-card">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div className="d-flex align-items-center gap-3">
              <div>
                <small className="text-muted d-block fs-11 text-uppercase">Target Entity</small>
                <span className="text-body fs-15">
                  {modelName || filteredHistoryData.model_name || 'Records'}
                </span>
              </div>

              <div className="border-start ps-3 ms-1">
                <small className="text-muted d-block fs-11 text-uppercase">Total Changes</small>
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-13 fw-normal py-1 px-2.5">
                  {filteredHistoryData.total_changes ?? '—'}
                </span>
              </div>

              <div className="border-start ps-3 ms-1">
                <small className="text-muted d-block fs-11 text-uppercase">Instances Affected</small>
                <span className="badge bg-info-subtle text-info border border-info-subtle fs-13 fw-normal py-1 px-2.5">
                  {filteredHistoryData.total_instances_affected ?? '—'}
                </span>
              </div>
            </div>

            {/* Tree Expansion Controls */}
            {/* <div className="d-flex align-items-center gap-2">
              <Button
                variant="outline-secondary"
                size="sm"
                className="d-flex align-items-center gap-1 fs-12 px-2.5 py-1"
                onClick={handleExpandAll}>
                <IconifyIcon icon="solar:alt-arrow-down-bold" className="fs-12" />
                Expand All
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                className="d-flex align-items-center gap-1 fs-12 px-2.5 py-1"
                onClick={handleCollapseAll}>
                <IconifyIcon icon="solar:alt-arrow-up-bold" className="fs-12" />
                Collapse All
              </Button>
            </div> */}
          </div>
        </div>
      )}

      {/* Filters Section */}
      <HistoryFilterCard
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        actionFilter={actionFilter}
        setActionFilter={setActionFilter}
        handleResetFilters={handleResetFilters}
        loading={loading}
      />

      {/* Loading State */}
      {loading && (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3 text-muted">Loading audit history logs...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')} className="border-0 shadow-sm">
          <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
          {error}
        </Alert>
      )}

      {/* History Tree */}
      {!loading && !error && (
        <>
          <HistoryTree
            isLazy={isLazy}
            lazyTreeData={lazyTreeData}
            loadingNodes={loadingNodes}
            onExpandYear={onExpandYear}
            onExpandMonth={onExpandMonth}
            onExpandDate={onExpandDate}
            filteredHistoryData={filteredHistoryData}
            expandedKeys={expandedKeys}
            toggleExpand={toggleExpand}
          />
          {paginationInfo && (
            <div className="mt-3 border-top pt-3 d-flex justify-content-end align-items-center">
              <PaginationBar
                info={paginationInfo}
                onPage={handlePageChange}
                disabled={loading}
              />
            </div>
          )}
        </>
      )}
    </AppModal>
  )
}

export default HistoryViewModal

import { useState, useEffect, useCallback, useRef } from 'react'
import { Modal, Alert, Spinner, Card, Badge, Collapse, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import ChangesTable from './ChangesTable'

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

  const getActionBadgeVariant = (action) => {
    switch (action?.toUpperCase()) {
      case 'CREATE':
        return 'success'
      case 'UPDATE':
        return 'primary'
      case 'DELETE':
        return 'danger'
      default:
        return 'secondary'
    }
  }

  const getActionIcon = (action) => {
    switch (action?.toUpperCase()) {
      case 'CREATE':
        return 'solar:add-circle-bold'
      case 'UPDATE':
        return 'solar:pen-2-bold'
      case 'DELETE':
        return 'solar:trash-bin-minimalistic-bold'
      default:
        return 'solar:history-bold'
    }
  }

  // Real-time client-side filter implementation
  const getFilteredHistory = () => {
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
  }

  const filteredHistoryData = getFilteredHistory()

  const renderHistoryTree = () => {
    if (!filteredHistoryData?.history) {
      return (
        <Alert variant="info" className="mb-0">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          No history records found
        </Alert>
      )
    }

    const years = Object.keys(filteredHistoryData.history).sort((a, b) => b - a)

    if (years.length === 0) {
      return (
        <Alert variant="info" className="mb-0">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
          No history records found matching current filters
        </Alert>
      )
    }

    return (
      <div className="history-tree">
        {years.map((year) => {
          const isYearExpanded = expandedKeys.has(year)
          const months = Object.keys(filteredHistoryData.history[year]).sort((a, b) => {
            const monthOrder = [
              'January',
              'February',
              'March',
              'April',
              'May',
              'June',
              'July',
              'August',
              'September',
              'October',
              'November',
              'December',
            ]
            return monthOrder.indexOf(b) - monthOrder.indexOf(a)
          })

          // Count total records in year
          const yearRecordCount = months.reduce((sum, month) => {
            return (
              sum +
              Object.keys(filteredHistoryData.history[year][month]).reduce((daySum, day) => {
                return daySum + filteredHistoryData.history[year][month][day].length
              }, 0)
            )
          }, 0)

          return (
            <Card key={year} className="mb-2 border">
              <Card.Header
                className="bg-light d-flex justify-content-between align-items-center py-2"
                onClick={() => toggleExpand(year)}
                style={{ cursor: 'pointer' }}>
                <div className="d-flex align-items-center">
                  <IconifyIcon icon={isYearExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'} className={'me-2 text-primary'} />
                  <IconifyIcon icon="solar:calendar-bold" className="me-2 text-secondary" />
                  <strong>{year}</strong>
                </div>
                <Badge bg="secondary" pill>
                  {yearRecordCount} records
                </Badge>
              </Card.Header>

              <Collapse in={isYearExpanded}>
                <Card.Body className="p-2">
                  {months.map((month) => {
                    const monthKey = `${year}-${month}`
                    const isMonthExpanded = expandedKeys.has(monthKey)
                    const days = Object.keys(filteredHistoryData.history[year][month]).sort((a, b) => b - a)

                    // Count total records in month
                    const monthRecordCount = days.reduce((sum, day) => {
                      return sum + filteredHistoryData.history[year][month][day].length
                    }, 0)

                    return (
                      <Card key={monthKey} className="mb-2 border-0 shadow-sm">
                        <Card.Header
                          className="bg-white cursor-pointer d-flex justify-content-between align-items-center py-2"
                          onClick={() => toggleExpand(monthKey)}
                          style={{ cursor: 'pointer' }}>
                          <div className="d-flex align-items-center">
                            <IconifyIcon
                              icon={isMonthExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                              className="me-2 text-info"
                              style={{ fontSize: '0.9rem' }}
                            />
                            <IconifyIcon icon="solar:calendar-mark-bold" className="me-2 text-info" style={{ fontSize: '0.9rem' }} />
                            <span className="fw-semibold">{month}</span>
                          </div>
                          <Badge bg="info" pill>
                            {monthRecordCount} records
                          </Badge>
                        </Card.Header>

                        <Collapse in={isMonthExpanded}>
                          <Card.Body className="p-2">
                            {days.map((day) => {
                              const dayKey = `${monthKey}-${day}`
                              const isDayExpanded = expandedKeys.has(dayKey)
                              const records = filteredHistoryData.history[year][month][day]

                              return (
                                <Card key={dayKey} className="mb-2 border">
                                  <Card.Header
                                    className="bg-light cursor-pointer d-flex justify-content-between align-items-center py-2"
                                    onClick={() => toggleExpand(dayKey)}
                                    style={{ cursor: 'pointer' }}>
                                    <div className="d-flex align-items-center">
                                      <IconifyIcon
                                        icon={isDayExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                        className="me-2"
                                        style={{ fontSize: '0.85rem' }}
                                      />
                                      <IconifyIcon icon="solar:calendar-date-bold" className="me-2" style={{ fontSize: '0.85rem' }} />
                                      <span>
                                        {month} {day}, {year}
                                      </span>
                                    </div>
                                    <Badge bg="warning" pill>
                                      {Array.isArray(records) ? records.length : 0} records
                                    </Badge>
                                  </Card.Header>

                                  <Collapse in={isDayExpanded}>
                                    <Card.Body className="p-0">
                                      <div className="list-group list-group-flush">
                                        {Array.isArray(records) &&
                                          records.map((record, index) => (
                                            <div key={record.id || index} className="list-group-item">
                                              <div className="d-flex justify-content-between align-items-start mb-2">
                                                <div className="d-flex align-items-center">
                                                  <IconifyIcon icon={getActionIcon(record.action)} className="me-2" style={{ fontSize: '1.2rem' }} />
                                                  <div>
                                                    <Badge bg={getActionBadgeVariant(record.action)} className="me-2">
                                                      {record.action_display || record.action}
                                                    </Badge>
                                                    <small className="text-muted">{formatTime(record.time)}</small>
                                                  </div>
                                                </div>
                                              </div>

                                              <div className="mb-2 d-flex flex-wrap align-items-center gap-3">
                                                <small className="text-muted">
                                                  <IconifyIcon icon="solar:user-bold" className="me-1" />
                                                  Performed by: <strong>{record.performed_by}</strong>
                                                </small>
                                                {record.user_type && (
                                                  <small className="text-muted">
                                                    <IconifyIcon icon="solar:shield-user-bold" className="me-1" />
                                                    User Type: <strong>{record.user_type}</strong>
                                                  </small>
                                                )}
                                                {record.ip_address && (
                                                  <small className="text-muted">
                                                    <IconifyIcon icon="solar:global-bold" className="me-1" />
                                                    IP Address: <strong>{record.ip_address}</strong>
                                                  </small>
                                                )}
                                              </div>

                                              {record.summary && (
                                                <div className="mb-2">
                                                  <small className="text-dark">{record.summary}</small>
                                                </div>
                                              )}

                                              {record.changes_made && record.changes_made.length > 0 && (
                                                <>
                                                  <ChangesTable changes={record.changes_made} />
                                                </>
                                              )}
                                            </div>
                                          ))}
                                      </div>
                                    </Card.Body>
                                  </Collapse>
                                </Card>
                              )
                            })}
                          </Card.Body>
                        </Collapse>
                      </Card>
                    )
                  })}
                </Card.Body>
              </Collapse>
            </Card>
          )
        })}
      </div>
    )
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
        <Card className="mb-3 border shadow-sm">
          <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
            <span className="fw-medium d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
              Filter History
            </span>
          </Card.Header>
          <Card.Body className="py-2">
            <Row className="g-2 align-items-end">
              <Col xs={12} md={3}>
                <div className="w-100 d-flex flex-column h-100 justify-content-end">
                  <Form.Label className="mb-2 small fw-semibold text-muted">Start Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={{ height: 38 }}
                  />
                </div>
              </Col>
              <Col xs={12} md={3}>
                <div className="w-100 d-flex flex-column h-100 justify-content-end">
                  <Form.Label className="mb-2 small fw-semibold text-muted">End Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={{ height: 38 }}
                  />
                </div>
              </Col>
              <Col xs={12} md={4}>
                <div className="w-100 d-flex flex-column h-100 justify-content-end">
                  <Form.Label className="mb-2 small fw-semibold text-muted">Search Filter</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Search by user name, action, operation, IP address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ height: 38 }}
                  />
                </div>
              </Col>
              <Col xs={12} md={2}>
                <AppButton
                  variant="outline-secondary"
                  className="w-100"
                  style={{ height: 38 }}
                  onClick={handleResetFilters}
                  disabled={loading || (!startDate && !endDate && !searchQuery)}
                >
                  <IconifyIcon icon="solar:restart-broken" className="me-1" />
                  Reset
                </AppButton>
              </Col>
            </Row>
          </Card.Body>
        </Card>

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
        {!loading && !error && renderHistoryTree()}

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

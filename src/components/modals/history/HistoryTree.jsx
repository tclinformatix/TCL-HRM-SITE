import { Alert, Card, Badge, Collapse, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryRecordCard from './HistoryRecordCard'

const HistoryTree = ({
  isLazy,
  lazyTreeData,
  loadingNodes,
  onExpandYear,
  onExpandMonth,
  onExpandDate,
  filteredHistoryData,
  expandedKeys,
  toggleExpand,
}) => {
  if (isLazy) {
    const years = lazyTreeData?.years || []
    if (years.length === 0) {
      return (
        <Alert variant="info" className="mb-0 border-0 shadow-sm rounded-3">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16" />
          No history records found
        </Alert>
      )
    }

    return (
      <div className="history-tree d-flex flex-column gap-3">
        {years.map((year) => {
          const isYearExpanded = expandedKeys.has(year)
          const isYearLoading = loadingNodes.has(year)
          const months = lazyTreeData.months[year] || []

          return (
            <Card key={year} className="border-0 shadow-sm rounded-3 overflow-hidden">
              <Card.Header
                className="bg-light-subtle d-flex justify-content-between align-items-center py-2 px-2 px-sm-3 border-0"
                onClick={() => onExpandYear(year)}
                style={{
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <div className="d-flex align-items-center gap-2">
                  {isYearLoading ? (
                    <Spinner animation="border" size="sm" variant="primary" className="me-1" />
                  ) : (
                    <IconifyIcon
                      icon={isYearExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                      className="text-primary fs-14"
                    />
                  )}
                  <IconifyIcon icon="solar:calendar-bold" className="text-secondary fs-16" />
                  <strong className="fs-15 text-body">{year}</strong>
                </div>
              </Card.Header>

              <Collapse in={isYearExpanded}>
                <Card.Body className="p-1.5 p-sm-2.5 border-top bg-transparent">
                  <div className="d-flex flex-column gap-2.5">
                    {months.map((m) => {
                      const monthKey = `${year}-${m.month}`
                      const isMonthExpanded = expandedKeys.has(monthKey)
                      const isMonthLoading = loadingNodes.has(monthKey)
                      const dates = lazyTreeData.dates[monthKey] || []

                      return (
                        <Card key={monthKey} className="border-0 bg-light-subtle rounded-3 overflow-hidden">
                          <Card.Header
                            className="bg-transparent d-flex justify-content-between align-items-center py-2 px-2 px-sm-3 border-0"
                            onClick={() => onExpandMonth(year, m.month, m.month_name)}
                            style={{
                              cursor: 'pointer',
                              userSelect: 'none',
                            }}
                          >
                            <div className="d-flex align-items-center gap-2">
                              {isMonthLoading ? (
                                <Spinner animation="border" size="sm" variant="info" className="me-1" />
                              ) : (
                                <IconifyIcon
                                  icon={isMonthExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                  className="text-info fs-13"
                                />
                              )}
                              <IconifyIcon icon="solar:calendar-mark-bold" className="text-info fs-15" />
                              <span className="fw-semibold text-body fs-14">{m.month_name}</span>
                            </div>
                          </Card.Header>

                          <Collapse in={isMonthExpanded}>
                            <Card.Body className="p-1 p-sm-2 border-top bg-transparent">
                              <div className="d-flex flex-column gap-2">
                                {dates.map((dateVal) => {
                                  const dateKey = `${year}-${m.month}-${dateVal}`
                                  const isDateExpanded = expandedKeys.has(dateKey)
                                  const isDateLoading = loadingNodes.has(dateKey)
                                  const records = lazyTreeData.audits[dateKey]

                                  return (
                                    <div key={dateKey} className="rounded-3 border border-light-subtle overflow-hidden">
                                      <div
                                        className="bg-body-secondary d-flex justify-content-between align-items-center py-2 px-2 px-sm-3 border-bottom"
                                        onClick={() => onExpandDate(year, m.month, dateVal)}
                                        style={{
                                          cursor: 'pointer',
                                          userSelect: 'none',
                                        }}
                                      >
                                        <div className="d-flex align-items-center gap-2">
                                          {isDateLoading ? (
                                            <Spinner animation="border" size="sm" variant="secondary" className="me-1" />
                                          ) : (
                                            <IconifyIcon
                                              icon={isDateExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                              className="text-body fs-12"
                                            />
                                          )}
                                          <IconifyIcon icon="solar:calendar-date-bold" className="text-muted fs-14" />
                                          <span className="fw-medium text-body fs-13">
                                            {m.month_name} {dateVal}, {year}
                                          </span>
                                        </div>
                                        {records && records.length > 0 && (
                                          <Badge bg="warning-subtle" pill className="px-2 py-1 font-normal fs-11 text-warning-emphasis">
                                            {records.length} record{records.length !== 1 ? 's' : ''}
                                          </Badge>
                                        )}
                                      </div>

                                      <Collapse in={isDateExpanded}>
                                        <div className="p-1.5 p-sm-3 bg-light-subtle">
                                          <div className="d-flex flex-column gap-2">
                                            {isDateLoading ? (
                                              <div className="text-center py-3">
                                                <Spinner animation="border" size="sm" variant="secondary" />
                                                <span className="ms-2 text-muted fs-12">Loading records...</span>
                                              </div>
                                            ) : records && records.length > 0 ? (
                                              records.map((record, index) => (
                                                <HistoryRecordCard key={record.id || index} record={record} />
                                              ))
                                            ) : (
                                              <div className="text-muted fs-12 text-center py-2">No records found for this date.</div>
                                            )}
                                          </div>
                                        </div>
                                      </Collapse>
                                    </div>
                                  )
                                })}
                              </div>
                            </Card.Body>
                          </Collapse>
                        </Card>
                      )
                    })}
                  </div>
                </Card.Body>
              </Collapse>
            </Card>
          )
        })}
      </div>
    )
  }

  // Fallback / Old non-lazy layout
  if (!filteredHistoryData?.history) {
    return (
      <Alert variant="info" className="mb-0 border-0 shadow-sm rounded-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16" />
        No history records found
      </Alert>
    )
  }

  const years = Object.keys(filteredHistoryData.history).sort((a, b) => b - a)

  if (years.length === 0) {
    return (
      <Alert variant="info" className="mb-0 border-0 shadow-sm rounded-3">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16" />
        No history records found matching current filters
      </Alert>
    )
  }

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

  return (
    <div className="history-tree d-flex flex-column gap-3">
      {years.map((year) => {
        const isYearExpanded = expandedKeys.has(year)
        const months = Object.keys(filteredHistoryData.history[year]).sort((a, b) => {
          return monthOrder.indexOf(b) - monthOrder.indexOf(a)
        })

        const yearRecordCount = months.reduce((sum, month) => {
          return (
            sum +
            Object.keys(filteredHistoryData.history[year][month]).reduce((daySum, day) => {
              return daySum + filteredHistoryData.history[year][month][day].length
            }, 0)
          )
        }, 0)

        return (
          <Card key={year} className="border-0 shadow-sm rounded-3 overflow-hidden">
            <Card.Header
              className="bg-light-subtle d-flex justify-content-between align-items-center py-2 px-2 px-sm-3 border-0"
              onClick={() => toggleExpand(year)}
              style={{
                cursor: 'pointer',
                userSelect: 'none'
              }}>
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon
                  icon={isYearExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                  className="text-primary fs-14"
                />
                <IconifyIcon icon="solar:calendar-bold" className="text-secondary fs-16" />
                <strong className="fs-15 text-body">{year}</strong>
              </div>
              <Badge bg="secondary-subtle" pill className="px-2.5 py-1 font-normal fs-12">
                {yearRecordCount} record{yearRecordCount !== 1 ? 's' : ''}
              </Badge>
            </Card.Header>

            <Collapse in={isYearExpanded}>
              <Card.Body className="p-1.5 p-sm-2.5 border-top bg-transparent">
                <div className="d-flex flex-column gap-2.5">
                  {months.map((month) => {
                    const monthKey = `${year}-${month}`
                    const isMonthExpanded = expandedKeys.has(monthKey)
                    const days = Object.keys(filteredHistoryData.history[year][month]).sort((a, b) => b - a)

                    const monthRecordCount = days.reduce((sum, day) => {
                      return sum + filteredHistoryData.history[year][month][day].length
                    }, 0)

                    return (
                      <Card key={monthKey} className="border-0 bg-light-subtle rounded-3 overflow-hidden">
                        <Card.Header
                          className="bg-transparent d-flex justify-content-between align-items-center py-2 px-2 px-sm-3 border-0"
                          onClick={() => toggleExpand(monthKey)}
                          style={{
                            cursor: 'pointer',
                            userSelect: 'none'
                          }}>
                          <div className="d-flex align-items-center gap-2">
                            <IconifyIcon
                              icon={isMonthExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                              className="text-info fs-13"
                            />
                            <IconifyIcon icon="solar:calendar-mark-bold" className="text-info fs-15" />
                            <span className="fw-semibold text-body fs-14">{month}</span>
                          </div>
                          <Badge bg="info-subtle" pill className="px-2 py-1 font-normal fs-11">
                            {monthRecordCount} record{monthRecordCount !== 1 ? 's' : ''}
                          </Badge>
                        </Card.Header>

                        <Collapse in={isMonthExpanded}>
                          <Card.Body className="p-1 p-sm-2 border-top bg-transparent">
                            <div className="d-flex flex-column gap-2">
                              {days.map((day) => {
                                const dayKey = `${monthKey}-${day}`
                                const isDayExpanded = expandedKeys.has(dayKey)
                                const records = filteredHistoryData.history[year][month][day]

                                return (
                                  <div key={dayKey} className="rounded-3 border border-light-subtle overflow-hidden">
                                    <div
                                      className="bg-body-secondary d-flex justify-content-between align-items-center py-2 px-2 px-sm-3 border-bottom"
                                      onClick={() => toggleExpand(dayKey)}
                                      style={{
                                        cursor: 'pointer',
                                        userSelect: 'none'
                                      }}>
                                      <div className="d-flex align-items-center gap-2">
                                        <IconifyIcon
                                          icon={isDayExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                          className="text-body fs-12"
                                        />
                                        <IconifyIcon icon="solar:calendar-date-bold" className="text-muted fs-14" />
                                        <span className="fw-medium text-body fs-13">
                                          {month} {day}, {year}
                                        </span>
                                      </div>
                                      <Badge bg="warning-subtle" pill className="px-2 py-1 font-normal fs-11 text-warning-emphasis">
                                        {Array.isArray(records) ? records.length : 0} record{records?.length !== 1 ? 's' : ''}
                                      </Badge>
                                    </div>

                                    <Collapse in={isDayExpanded}>
                                      <div className="p-1.5 p-sm-3 bg-light-subtle">
                                        <div className="d-flex flex-column gap-2">
                                          {Array.isArray(records) &&
                                            records.map((record, index) => (
                                              <HistoryRecordCard key={record.id || index} record={record} />
                                            ))}
                                        </div>
                                      </div>
                                    </Collapse>
                                  </div>
                                )
                              })}
                            </div>
                          </Card.Body>
                        </Collapse>
                      </Card>
                    )
                  })}
                </div>
              </Card.Body>
            </Collapse>
          </Card>
        )
      })}
    </div>
  )
}

export default HistoryTree

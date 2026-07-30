import { Alert, Card, Badge, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryRecordCard from './HistoryRecordCard'

const HistoryTree = ({ filteredHistoryData, expandedKeys, toggleExpand }) => {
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
              className="bg-light-subtle d-flex justify-content-between align-items-center py-2.5 px-3 border-0"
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
              <Card.Body className="p-2.5 border-top bg-transparent">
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
                          className="bg-transparent d-flex justify-content-between align-items-center py-2 px-3 border-0"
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
                          <Card.Body className="p-2 border-top bg-transparent">
                            <div className="d-flex flex-column gap-2">
                              {days.map((day) => {
                                const dayKey = `${monthKey}-${day}`
                                const isDayExpanded = expandedKeys.has(dayKey)
                                const records = filteredHistoryData.history[year][month][day]

                                return (
                                  <div key={dayKey} className="rounded-3 border border-light-subtle overflow-hidden">
                                    <div
                                      className="bg-body-secondary d-flex justify-content-between align-items-center py-2 px-3 border-bottom"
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
                                      <Badge bg="warning-subtle" pill className="px-2 py-1 font-normal fs-11">
                                        {Array.isArray(records) ? records.length : 0} record{records?.length !== 1 ? 's' : ''}
                                      </Badge>
                                    </div>

                                    <Collapse in={isDayExpanded}>
                                      <div className="p-3 bg-light-subtle">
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

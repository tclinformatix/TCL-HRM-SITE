import { Alert, Card, Badge, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryRecordCard from './HistoryRecordCard'

const HistoryTree = ({ filteredHistoryData, expandedKeys, toggleExpand }) => {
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
    <div className="history-tree">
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
          <Card key={year} className="mb-2 border-0 shadow-sm">
            <Card.Header
              className="bg-light d-flex justify-content-between align-items-center py-2"
              onClick={() => toggleExpand(year)}
              style={{ cursor: 'pointer' }}>
              <div className="d-flex align-items-center">
                <IconifyIcon
                  icon={isYearExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                  className="me-2 text-primary"
                />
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
                              <Card key={dayKey} className="mb-2 border-0 shadow-sm">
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
                                  <Card.Body className="p-2 bg-light-subtle">
                                    <div className="d-flex flex-column gap-2">
                                      {Array.isArray(records) &&
                                        records.map((record, index) => (
                                          <HistoryRecordCard key={record.id || index} record={record} />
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

export default HistoryTree

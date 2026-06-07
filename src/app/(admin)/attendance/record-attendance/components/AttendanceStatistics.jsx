'use client'

import React from 'react'
import { Card, CardBody, Col, Row, Spinner, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AttendanceStatistics = ({
  summaryData = {},
  loading = false,
  showStats = false,
  statusChoices = [],
  selectedStatus = '',
  onStatusChange,
}) => {
  // Extract info from summaryData supporting both flat and nested schemas
  const stats = summaryData?.summary || summaryData || {}
  
  const date = summaryData?.date || ''
  const weekday = summaryData?.weekday || ''
  const isHoliday = summaryData?.is_holiday || false
  const holidayName = summaryData?.holiday_name || summaryData?.holiday_info?.name || null
  const holidayInfo = summaryData?.holiday_info || null
  
  const totalRecords = stats.total_records ?? 0
  const presentCount = stats.present_count ?? 0
  const lateCount = stats.late_count ?? 0
  const halfDayCount = stats.half_day_count ?? 0
  const onLeaveCount = stats.on_leave_count ?? 0
  const holidayCount = stats.holiday_count ?? 0
  const exchangedLeaveCount = stats.exchanged_leave_count ?? 0
  const absentCount = stats.absent_count ?? 0

  // Maps card identifier to backend status key from statusChoices
  const getStatusKey = (cardType) => {
    if (cardType === 'total') return ''

    const mapping = {
      present: 'present',
      late: 'late',
      halfday: 'half day',
      onleave: 'on leave',
      holiday: 'holiday',
      exchanged: 'exchanged leave',
      absent: 'absent',
    }

    const targetKey = mapping[cardType]

    if (statusChoices && statusChoices.length > 0) {
      const match = statusChoices.find((opt) => {
        const val = opt.value.toLowerCase().replace(/[^a-z0-9]/g, '')
        const target = targetKey.replace(/[^a-z0-9]/g, '')
        return val === target
      })
      if (match) return match.value
    }

    return targetKey
  }

  // Determines if a statistics card matches the current filter status
  const isCardSelected = (cardType) => {
    const key = getStatusKey(cardType)
    if (key === '') {
      return !selectedStatus
    }
    return selectedStatus && selectedStatus.toLowerCase() === key.toLowerCase()
  }

  // Handlers for card click events
  const handleCardClick = (cardType) => {
    if (onStatusChange) {
      onStatusChange(getStatusKey(cardType))
    }
  }

  return (
    <Collapse in={showStats}>
      <div className="mb-4 animate__animated animate__fadeIn">
        {/* Style block for self-contained theme colors, click effects, and active state styles */}
        <style>{`
          .card-stat-records {
              background-color: rgba(93, 109, 126, 0.08) !important;
              border: 1px solid rgba(93, 109, 126, 0.15) !important;
          }
          .card-stat-records .avatar-sm {
              background-color: #5d6d7e !important;
          }
          .card-stat-active-records {
              border: 2px solid #5d6d7e !important;
              box-shadow: 0 0 12px rgba(93, 109, 126, 0.4) !important;
          }

          .card-stat-present {
              background-color: rgba(121, 185, 125, 0.08) !important;
              border: 1px solid rgba(121, 185, 125, 0.15) !important;
          }
          .card-stat-present .avatar-sm {
              background-color: #79b97d !important;
          }
          .card-stat-active-present {
              border: 2px solid #79b97d !important;
              box-shadow: 0 0 12px rgba(121, 185, 125, 0.4) !important;
          }

          .card-stat-late {
              background-color: rgba(222, 151, 63, 0.08) !important;
              border: 1px solid rgba(222, 151, 63, 0.15) !important;
          }
          .card-stat-late .avatar-sm {
              background-color: #de973f !important;
          }
          .card-stat-active-late {
              border: 2px solid #de973f !important;
              box-shadow: 0 0 12px rgba(222, 151, 63, 0.4) !important;
          }

          .card-stat-halfday {
              background-color: rgba(97, 181, 201, 0.08) !important;
              border: 1px solid rgba(97, 181, 201, 0.15) !important;
          }
          .card-stat-halfday .avatar-sm {
              background-color: #61b5c9 !important;
          }
          .card-stat-active-halfday {
              border: 2px solid #61b5c9 !important;
              box-shadow: 0 0 12px rgba(97, 181, 201, 0.4) !important;
          }

          .card-stat-onleave {
              background-color: rgba(166, 166, 166, 0.08) !important;
              border: 1px solid rgba(166, 166, 166, 0.15) !important;
          }
          .card-stat-onleave .avatar-sm {
              background-color: #a6a6a6 !important;
          }
          .card-stat-active-onleave {
              border: 2px solid #a6a6a6 !important;
              box-shadow: 0 0 12px rgba(166, 166, 166, 0.4) !important;
          }

          .card-stat-holiday {
              background-color: rgba(243, 156, 18, 0.08) !important;
              border: 1px solid rgba(243, 156, 18, 0.15) !important;
          }
          .card-stat-holiday .avatar-sm {
              background-color: #f39c12 !important;
          }
          .card-stat-active-holiday {
              border: 2px solid #f39c12 !important;
              box-shadow: 0 0 12px rgba(243, 156, 18, 0.4) !important;
          }

          .card-stat-exchanged {
              background-color: rgba(74, 83, 88, 0.08) !important;
              border: 1px solid rgba(74, 83, 88, 0.15) !important;
          }
          .card-stat-exchanged .avatar-sm {
              background-color: #4a5358 !important;
          }
          .card-stat-active-exchanged {
              border: 2px solid #4a5358 !important;
              box-shadow: 0 0 12px rgba(74, 83, 88, 0.4) !important;
          }

          .card-stat-absent {
              background-color: rgba(214, 111, 106, 0.08) !important;
              border: 1px solid rgba(214, 111, 106, 0.15) !important;
          }
          .card-stat-absent .avatar-sm {
              background-color: #d66f6a !important;
          }
          .card-stat-active-absent {
              border: 2px solid #d66f6a !important;
              box-shadow: 0 0 12px rgba(214, 111, 106, 0.4) !important;
          }

          .stat-card-clickable {
              cursor: pointer;
              transition: all 0.2s ease-in-out;
              user-select: none;
          }
          .stat-card-clickable:hover {
              transform: translateY(-3px);
              box-shadow: 0 6px 15px rgba(0, 0, 0, 0.1) !important;
          }
        `}</style>

        {/* Date and Holiday Banner */}
        <div className="d-flex justify-content-between align-items-center mb-3 bg-light bg-opacity-50 p-2 rounded border border-light flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:calendar-date-broken" className="text-primary fs-18" />
            <span className="fw-semibold text-dark fs-12">
              Attendance Date: <span className="text-primary">{date || 'N/A'}</span> 
              {weekday && <span className="text-muted ms-1">({weekday})</span>}
            </span>
          </div>
          {isHoliday && (
            <div className="d-flex align-items-center gap-2 text-warning fw-semibold fs-12">
              <IconifyIcon icon="solar:confetti-broken" className="fs-18" />
              <span>
                Holiday today: <span className="text-decoration-underline">{holidayName || 'Public Holiday'}</span>
                {holidayInfo && <span className="text-muted ms-1 fw-normal">({holidayInfo})</span>}
              </span>
            </div>
          )}
        </div>

        {/* Statistics Grid */}
        <Row className="row-cols-1 row-cols-sm-2 row-cols-md-4 row-cols-xl-8 g-3 mb-3">
          {/* Total Records */}
          <Col>
            <Card
              className={`card-stat-records stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('total') ? 'card-stat-active-records' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('total')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">{loading ? <Spinner animation="border" size="sm" /> : totalRecords}</h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Total Records</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Present */}
          <Col>
            <Card
              className={`card-stat-present stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('present') ? 'card-stat-active-present' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('present')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : presentCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Present</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Late */}
          <Col>
            <Card
              className={`card-stat-late stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('late') ? 'card-stat-active-late' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('late')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : lateCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Late</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Half Day */}
          <Col>
            <Card
              className={`card-stat-halfday stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('halfday') ? 'card-stat-active-halfday' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('halfday')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : halfDayCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Half Day</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* On Leave */}
          <Col>
            <Card
              className={`card-stat-onleave stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('onleave') ? 'card-stat-active-onleave' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('onleave')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:calendar-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : onLeaveCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">On Leave</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Holiday */}
          <Col>
            <Card
              className={`card-stat-holiday stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('holiday') ? 'card-stat-active-holiday' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('holiday')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:sun-fog-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : holidayCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Holiday</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Exchanged Leave */}
          <Col>
            <Card
              className={`card-stat-exchanged stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('exchanged') ? 'card-stat-active-exchanged' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('exchanged')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:refresh-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : exchangedLeaveCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Exchanged</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Absent */}
          <Col>
            <Card
              className={`card-stat-absent stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('absent') ? 'card-stat-active-absent' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('absent')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:close-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : absentCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Absent</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </div>
    </Collapse>
  )
}

export default AttendanceStatistics

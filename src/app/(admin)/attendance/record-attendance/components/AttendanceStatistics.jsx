'use client'

import React from 'react'
import { Card, CardBody, Col, Row, Spinner, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const AttendanceStatistics = ({ summaryData = {}, loading = false, showStats = false }) => {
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
  const departmentBreakdown = stats.department_breakdown ?? {}
  
  const deptEntries = Object.entries(departmentBreakdown)

  return (
    <Collapse in={showStats}>
      <div className="mb-4 animate__animated animate__fadeIn">
        {/* Style block for self-contained theme colors */}
        <style>{`
          .card-stat-records {
              background-color: rgba(93, 109, 126, 0.08) !important;
              border: 1px solid rgba(93, 109, 126, 0.15) !important;
          }
          .card-stat-records .avatar-sm {
              background-color: #5d6d7e !important;
          }

          .card-stat-present {
              background-color: rgba(121, 185, 125, 0.08) !important;
              border: 1px solid rgba(121, 185, 125, 0.15) !important;
          }
          .card-stat-present .avatar-sm {
              background-color: #79b97d !important;
          }

          .card-stat-late {
              background-color: rgba(222, 151, 63, 0.08) !important;
              border: 1px solid rgba(222, 151, 63, 0.15) !important;
          }
          .card-stat-late .avatar-sm {
              background-color: #de973f !important;
          }

          .card-stat-halfday {
              background-color: rgba(97, 181, 201, 0.08) !important;
              border: 1px solid rgba(97, 181, 201, 0.15) !important;
          }
          .card-stat-halfday .avatar-sm {
              background-color: #61b5c9 !important;
          }

          .card-stat-onleave {
              background-color: rgba(166, 166, 166, 0.08) !important;
              border: 1px solid rgba(166, 166, 166, 0.15) !important;
          }
          .card-stat-onleave .avatar-sm {
              background-color: #a6a6a6 !important;
          }

          .card-stat-holiday {
              background-color: rgba(243, 156, 18, 0.08) !important;
              border: 1px solid rgba(243, 156, 18, 0.15) !important;
          }
          .card-stat-holiday .avatar-sm {
              background-color: #f39c12 !important;
          }

          .card-stat-exchanged {
              background-color: rgba(74, 83, 88, 0.08) !important;
              border: 1px solid rgba(74, 83, 88, 0.15) !important;
          }
          .card-stat-exchanged .avatar-sm {
              background-color: #4a5358 !important;
          }

          .card-stat-absent {
              background-color: rgba(214, 111, 106, 0.08) !important;
              border: 1px solid rgba(214, 111, 106, 0.15) !important;
          }
          .card-stat-absent .avatar-sm {
              background-color: #d66f6a !important;
          }

          .progress {
              background-color: rgba(0, 0, 0, 0.05);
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
            <Card className="card-stat-records h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-present h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-late h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-halfday h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-onleave h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-holiday h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-exchanged h-100 mb-0 shadow-sm border-0">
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
            <Card className="card-stat-absent h-100 mb-0 shadow-sm border-0">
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

        {/* Department Breakdown Section */}
        {deptEntries.length > 0 && (
          <Card className="border-0 shadow-sm mb-3">
            <CardBody className="p-3">
              <div className="d-flex align-items-center gap-2 mb-2">
                <IconifyIcon icon="solar:folder-with-files-broken" className="text-primary fs-18" />
                <h6 className="mb-0 fw-semibold text-dark fs-12">Department Breakdown</h6>
              </div>
              <Row className="row-cols-2 row-cols-md-4 row-cols-lg-6 g-3">
                {deptEntries.map(([dept, count]) => {
                  const percentage = totalRecords > 0 ? Math.round((count / totalRecords) * 100) : 0
                  return (
                    <Col key={dept}>
                      <div className="bg-light bg-opacity-50 p-2 rounded border border-light">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="text-dark text-truncate fs-12 fw-medium" title={dept} style={{ fontSize: '11px' }}>
                            {dept}
                          </span>
                          <span className="badge bg-primary bg-opacity-10 text-primary fs-10 px-2 py-1 rounded-pill">
                            {count}
                          </span>
                        </div>
                        <div className="progress" style={{ height: '4px' }}>
                          <div
                            className="progress-bar bg-primary"
                            role="progressbar"
                            style={{ width: `${percentage}%` }}
                            aria-valuenow={percentage}
                            aria-valuemin="0"
                            aria-valuemax="100"
                          />
                        </div>
                        <div className="d-flex justify-content-end mt-1">
                          <span className="text-muted" style={{ fontSize: '9px' }}>{percentage}%</span>
                        </div>
                      </div>
                    </Col>
                  )
                })}
              </Row>
            </CardBody>
          </Card>
        )}
      </div>
    </Collapse>
  )
}

export default AttendanceStatistics

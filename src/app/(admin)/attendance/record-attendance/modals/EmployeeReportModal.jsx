'use client'

import React from 'react'
import { Spinner, Card, CardHeader, CardBody, Badge, Table, Button, Dropdown } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'
import SafeChart from '../components/SafeChart'
import { getEmployeeAttendanceChart, getStatusColor, capitalizeStatus } from '../utils/chartConfigs'

const EmployeeReportModal = ({
  show,
  onHide,
  reportData,
  loading = false,
  onNotesView,
  onExportReport,
  uiPermissions,
}) => {
  const getModalTitle = () => {
    if (!reportData) return 'Employee Report'
    const typeLabel = reportData.report_type === 'daily'
      ? 'Daily'
      : reportData.report_type === 'weekly'
        ? 'Weekly'
        : reportData.report_type === 'monthly'
          ? 'Monthly'
          : ''
    return `Employee ${typeLabel} Report`
  }

  const getIcon = () => {
    if (!reportData) return 'solar:document-text-broken'
    return reportData.report_type === 'daily'
      ? 'solar:calendar-broken'
      : reportData.report_type === 'weekly'
        ? 'solar:calendar-linear'
        : 'solar:document-text-broken'
  }

  const getTargetDate = () => {
    if (!reportData) return ''
    if (reportData.report_type === 'daily') {
      return reportData.report_date?.date || ''
    }
    if (reportData.report_type === 'weekly') {
      return reportData.report_period?.week_start || ''
    }
    if (reportData.report_type === 'monthly') {
      return reportData.report_period?.start_date || ''
    }
    return ''
  }

  const targetDate = getTargetDate()
  const canExportPdf = uiPermissions?.canExport || false
  const canExportExcel = uiPermissions?.canExportExcel || false
  const showExport = reportData && (canExportPdf || canExportExcel)

  const exportDropdown = showExport && (
    <Dropdown className="custom-export-dropdown">
      <Dropdown.Toggle
        as={Button}
        variant="outline-primary"
        size="sm"
        className="arrow-none d-inline-flex align-items-center gap-1"
        style={{ height: '32px' }}
      >
        <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
        Export
        <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-14" />
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {canExportPdf && (
          <Dropdown.Item onClick={() => onExportReport?.(reportData.report_type, 'pdf', reportData.employee_info.employee_id, targetDate)}>
            <IconifyIcon icon="solar:document-bold" className="me-2 text-danger fs-16 align-middle" />
            Export PDF
          </Dropdown.Item>
        )}
        {canExportExcel && (
          <Dropdown.Item onClick={() => onExportReport?.(reportData.report_type, 'excel', reportData.employee_info.employee_id, targetDate)}>
            <IconifyIcon icon="solar:document-bold" className="me-2 text-success fs-16 align-middle" />
            Export Excel
          </Dropdown.Item>
        )}
      </Dropdown.Menu>
    </Dropdown>
  )

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <span>
          <IconifyIcon icon={getIcon()} className="me-2 text-primary align-middle" />
          {getModalTitle()}
        </span>
      }
      size="xl"
      showFooter={false}
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Loading employee {reportData?.report_type || 'attendance'} report...</p>
          <small className="text-muted">Fetching real-time data from API...</small>
        </div>
      ) : reportData ? (
        <div>
          {/* Employee Info & Report Overview Banner */}
          <div className="card border border-light shadow-sm mb-4">
            <div className="card-body p-3">
              <div className="row align-items-center g-3">
                <div className="col-md-6 d-flex align-items-center gap-3">
                  <div className="avatar-lg bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '64px', height: '64px' }}>
                    <IconifyIcon icon="solar:user-circle-broken" className="fs-36" />
                  </div>
                  <div className="text-start">
                    <h5 className="fw-bold mb-1 text-primary">{reportData.employee_info.full_name}</h5>
                    <div className="d-flex flex-wrap gap-2 align-items-center fs-13 mb-1">
                      <span className="badge bg-soft-secondary text-secondary fw-semibold">ID: {reportData.employee_info.employee_id}</span>
                      <span className="text-muted">•</span>
                      <span className="text-dark fw-medium">{reportData.employee_info.department}</span>
                    </div>
                    <div className="text-muted fs-12 d-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:buildings-broken" className="fs-14" />
                      <span>{reportData.employee_info.company}</span>
                    </div>
                  </div>
                </div>

                <div className="col-md-6 border-start-md text-start">
                  <div className="ps-md-4 py-1">
                    <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                      <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
                      Report Overview
                    </h6>
                    {reportData.report_type === 'daily' && reportData.report_date && (
                      <div className="row g-2 fs-13">
                        <div className="col-6">
                          <span className="text-muted d-block small">Date</span>
                          <span className="text-dark fw-medium">
                            {new Date(reportData.report_date.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="col-3">
                          <span className="text-muted d-block small">Day</span>
                          <span className="text-dark fw-medium">{reportData.report_date.weekday}</span>
                        </div>
                        <div className="col-3">
                          <span className="text-muted d-block small mb-0.5">Status</span>
                          <StatusBadge value={reportData.attendance_data?.status || 'no_record'} />
                        </div>
                      </div>
                    )}
                    {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.report_period && (
                      <div className="row g-2 fs-13">
                        <div className="col-6">
                          <span className="text-muted d-block small">Period</span>
                          <span className="text-dark fw-medium text-truncate d-block" title={reportData.report_type === 'weekly' ? `${reportData.report_period.week_start} to ${reportData.report_period.week_end}` : `${reportData.report_period.start_date} to ${reportData.report_period.end_date}`}>
                            {reportData.report_type === 'weekly' ? `${reportData.report_period.week_start} - ${reportData.report_period.week_end}` : `${reportData.report_period.start_date} - ${reportData.report_period.end_date}`}
                          </span>
                        </div>
                        <div className="col-3">
                          <span className="text-muted d-block small">Working Days</span>
                          <span className="text-dark fw-medium">{reportData.report_period.working_days}</span>
                        </div>
                        <div className="col-3">
                          <span className="text-muted d-block small">Attendance</span>
                          <span className="text-success fw-bold">{reportData.summary?.attendance_percentage || '0%'}</span>
                        </div>
                      </div>
                    )}
                    {reportData.strict_attendance_mode && (
                      <div className="mt-2">
                        <Badge className="badge-soft-info fs-11">
                          <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                          Strict Mode (BioTime Data)
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Daily Report Content */}
          {reportData.report_type === 'daily' && reportData.attendance_data && (
            <div className="row mb-4">
              <div className="col-12">
                <Card className="shadow-sm border border-light">
                  <CardHeader className="bg-white border-bottom border-light py-3">
                    <h6 className="mb-0 fw-semibold">Daily Attendance Details</h6>
                  </CardHeader>
                  <CardBody>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <div className="p-3 bg-light rounded-3 border border-light-subtle h-100 text-start">
                          <span className="text-muted small fw-medium d-block mb-1">Check In</span>
                          <h4 className="fw-bold text-dark mb-1">{reportData.attendance_data.clock_in}</h4>
                          <span className="text-secondary small d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:map-point-broken" className="fs-14" />
                            {reportData.attendance_data.check_in_location || 'HO'}
                          </span>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="p-3 bg-light rounded-3 border border-light-subtle h-100 text-start">
                          <span className="text-muted small fw-medium d-block mb-1">Check Out</span>
                          <h4 className="fw-bold text-dark mb-1">{reportData.attendance_data.clock_out}</h4>
                          <span className="text-secondary small d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:map-point-broken" className="fs-14" />
                            {reportData.attendance_data.check_out_location || 'HO'}
                          </span>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="p-3 bg-light rounded-3 border border-light-subtle h-100 text-start">
                          <span className="text-muted small fw-medium d-block mb-1">Work Summary</span>
                          <h4 className="fw-bold text-dark mb-1">{reportData.attendance_data.total_worked_hours}h</h4>
                          <span className="text-secondary small">
                            Regular: {reportData.attendance_data.regular_hours}h | Overtime: {reportData.attendance_data.overtime_hours}h
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Notes for Daily Report */}
                    {reportData.attendance_data.notes && reportData.attendance_data.notes !== 'No notes available' && (
                      <div className="mt-4 text-start">
                        <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-1.5">
                          <IconifyIcon icon="solar:notes-broken" className="text-primary fs-16" />
                          Attendance Notes
                        </h6>
                        <div className="bg-light rounded-3 p-3 border border-light-subtle">
                          <pre className="mb-0 text-dark fs-13 lh-base" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                            {reportData.attendance_data.notes}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* Punch Details for Daily Report */}
                    {reportData.punch_details &&
                      reportData.punch_details.all_punch_times &&
                      reportData.punch_details.all_punch_times.length > 0 && (
                        <div className="mt-4">
                          <h6 className="fw-semibold mb-2">All Punch Times</h6>
                          <div className="table-responsive">
                            <Table size="sm" striped bordered hover className="align-middle fs-13">
                              <thead className="table-light">
                                <tr>
                                  <th>#</th>
                                  <th>Time</th>
                                  <th>Location</th>
                                  <th>Terminal</th>
                                </tr>
                              </thead>
                              <tbody>
                                {reportData.punch_details.all_punch_times.map((punch, idx) => (
                                  <tr key={idx}>
                                    <td>{idx + 1}</td>
                                    <td>{punch.time}</td>
                                    <td>{punch.location}</td>
                                    <td>{punch.terminal}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </Table>
                          </div>
                        </div>
                      )}
                  </CardBody>
                </Card>
              </div>
            </div>
          )}

          {/* Summary Stats for Weekly/Monthly */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
            <div className="row g-3 mb-4">
              <div className="col-4 col-md-2">
                <div className="text-center p-3 bg-success bg-opacity-10 rounded">
                  <h4 className="text-success fw-bold mb-1">{reportData.summary.present_days || 0}</h4>
                  <small className="text-muted fw-medium fs-11">Present Days</small>
                </div>
              </div>
              <div className="col-4 col-md-2">
                <div className="text-center p-3 bg-warning bg-opacity-10 rounded">
                  <h4 className="text-warning fw-bold mb-1">{reportData.summary.late_days || 0}</h4>
                  <small className="text-muted fw-medium fs-11">Late Days</small>
                </div>
              </div>
              <div className="col-4 col-md-2">
                <div className="text-center p-3 bg-danger bg-opacity-10 rounded">
                  <h4 className="text-danger fw-bold mb-1">{reportData.summary.absent_days || 0}</h4>
                  <small className="text-muted fw-medium fs-11">Absent Days</small>
                </div>
              </div>
              <div className="col-4 col-md-2">
                <div className="text-center p-3 bg-info bg-opacity-10 rounded">
                  <h4 className="text-info fw-bold mb-1">{reportData.summary.half_days || 0}</h4>
                  <small className="text-muted fw-medium fs-11">Half Days</small>
                </div>
              </div>
              <div className="col-4 col-md-2">
                <div className="text-center p-3 bg-secondary bg-opacity-10 rounded">
                  <h4 className="text-secondary fw-bold mb-1">{reportData.summary.on_leave_days || 0}</h4>
                  <small className="text-muted fw-medium fs-11">On Leave</small>
                </div>
              </div>
              <div className="col-4 col-md-2">
                <div className="text-center p-3 bg-primary bg-opacity-10 rounded">
                  <h4 className="text-primary fw-bold mb-1">{reportData.time_summary?.total_worked_hours || '0.0'}h</h4>
                  <small className="text-muted fw-medium fs-11">Total Hours</small>
                </div>
              </div>
            </div>
          )}

          {/* Charts for Weekly/Monthly Reports */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
            <div className="row mb-4">
              <div className="col-md-12">
                <Card className="shadow-sm border border-light">
                  <CardHeader className="bg-white border-bottom border-light py-3">
                    <h6 className="mb-0 fw-semibold">{reportData.report_type === 'weekly' ? 'Weekly' : 'Monthly'} Attendance Overview</h6>
                  </CardHeader>
                  <CardBody>
                    <SafeChart chartConfig={getEmployeeAttendanceChart(reportData)} type="bar" height={350} />
                  </CardBody>
                </Card>
              </div>
            </div>
          )}

          {/* Time Summary Cards for Weekly/Monthly */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.time_summary && (
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <Card className="bg-primary bg-opacity-10 border border-primary border-opacity-20 shadow-none">
                  <CardBody className="text-center py-3">
                    <h4 className="text-primary fw-bold mb-1">{reportData.time_summary.total_worked_hours}h</h4>
                    <p className="mb-0 text-muted fs-13">Total Work Hours</p>
                  </CardBody>
                </Card>
              </div>
              <div className="col-md-4">
                <Card className="bg-success bg-opacity-10 border border-success border-opacity-20 shadow-none">
                  <CardBody className="text-center py-3">
                    <h4 className="text-success fw-bold mb-1">{reportData.time_summary.average_daily_hours}h</h4>
                    <p className="mb-0 text-muted fs-13">Average Daily Hours</p>
                  </CardBody>
                </Card>
              </div>
              <div className="col-md-4">
                <Card className="bg-warning bg-opacity-10 border border-warning border-opacity-20 shadow-none">
                  <CardBody className="text-center py-3">
                    <h4 className="text-warning fw-bold mb-1">{reportData.time_summary.total_overtime_hours}h</h4>
                    <p className="mb-0 text-muted fs-13">Overtime Hours</p>
                  </CardBody>
                </Card>
              </div>
            </div>
          )}

          {/* Holiday Details for Weekly/Monthly */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') &&
            reportData.holiday_details &&
            reportData.holiday_details.holiday_list &&
            reportData.holiday_details.holiday_list.length > 0 && (
              <Card className="mb-4 shadow-sm border border-light">
                <CardHeader className="bg-white border-bottom border-light py-3">
                  <h6 className="mb-0 fw-semibold">Holidays ({reportData.holiday_details.total_holidays})</h6>
                </CardHeader>
                <CardBody>
                  <div className="row g-3">
                    {reportData.holiday_details.holiday_list.map((holiday, idx) => (
                      <div key={idx} className="col-md-6">
                        <div className="d-flex align-items-center">
                          <div className="avatar-sm bg-warning bg-opacity-20 rounded me-3 d-flex align-items-center justify-content-center p-2">
                            <IconifyIcon icon="solar:calendar-broken" className="text-warning fs-18" />
                          </div>
                          <div>
                            <div className="fw-semibold fs-13 text-dark">{holiday.name}</div>
                            <small className="text-muted">
                              {holiday.date} ({holiday.type})
                            </small>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>
            )}

          {/* Detailed Records Table */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && (
            <Card className="shadow-sm border border-light">
              <CardHeader className="bg-white border-bottom border-light py-3">
                <h6 className="mb-0 fw-semibold">{reportData.report_type === 'weekly' ? 'Daily' : 'Detailed'} Attendance Details</h6>
              </CardHeader>
              <CardBody className="p-0">
                <div className="table-responsive">
                  <Table striped hover className="align-middle mb-0 fs-13">
                    <thead className="table-light">
                      <tr>
                        <th className="ps-3">Date</th>
                        <th>Day</th>
                        <th>Check In</th>
                        <th>Check Out</th>
                        <th>Hours</th>
                        <th>Status</th>
                        <th className="pe-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(reportData.report_type === 'weekly' ? reportData.daily_attendance : reportData.detailed_attendance)?.map((record, idx) => (
                        <tr key={idx} className={record.is_non_working_day ? 'table-secondary opacity-75' : ''}>
                          <td className="ps-3 fw-medium">{record.date}</td>
                          <td>{record.weekday}</td>
                          <td>{record.clock_in}</td>
                          <td>{record.clock_out}</td>
                          <td>{record.total_worked_hours}h</td>
                          <td>
                            <StatusBadge value={record.status} />
                            {record.is_holiday && <IconifyIcon icon="solar:calendar-broken" className="text-warning ms-1" title="Holiday" />}
                            {record.is_weekend && <IconifyIcon icon="solar:moon-broken" className="text-secondary ms-1" title="Weekend" />}
                          </td>
                          <td className="pe-3">
                            {record.notes && record.notes.length > 30 ? (
                              <div>
                                <small className="text-muted">{record.notes.substring(0, 30)}...</small>
                                <Button
                                  variant="link"
                                  size="sm"
                                  className="p-0 ms-1 text-decoration-none"
                                  onClick={() => onNotesView(record.notes)}
                                >
                                  <small>View More</small>
                                </Button>
                              </div>
                            ) : (
                              <small className="text-muted">{record.notes || 'No notes'}</small>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      ) : (
        <div className="text-center py-5">
          <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
          <h5 className="text-muted">No Report Data</h5>
          <p className="text-muted mb-0">Unable to load employee attendance data.</p>
        </div>
      )}
      {/* Custom footer on the right side next to the Close button */}
      <div className="d-flex align-items-center justify-content-end gap-2 border-top pt-3 mt-4">
        <Button variant="outline-secondary" size="sm" onClick={onHide} style={{ height: '32px' }}>
          Close
        </Button>
        {exportDropdown}
      </div>
    </AppModal>
  )
}

export default EmployeeReportModal

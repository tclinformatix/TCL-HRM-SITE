'use client'

import React from 'react'
import { Spinner, Card, CardHeader, CardBody, Badge, Table, Button } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SafeChart from '../components/SafeChart'
import { getEmployeeAttendanceChart, getStatusColor, capitalizeStatus } from '../utils/chartConfigs'

const EmployeeReportModal = ({
  show,
  onHide,
  reportData,
  loading = false,
  onNotesView,
  onExportDaily,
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
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Loading employee {reportData?.report_type || 'attendance'} report...</p>
          <small className="text-muted">Fetching real-time data from API...</small>
        </div>
      ) : reportData ? (
        <div>
          {/* Employee Info */}
          <div className="mb-4">
            <div className="row">
              <div className="col-md-6">
                <h5 className="text-primary fw-semibold">{reportData.employee_info.full_name}</h5>
                <p className="text-muted mb-1">ID: {reportData.employee_info.employee_id}</p>
                <p className="text-muted mb-1">Department: {reportData.employee_info.department}</p>
                <p className="text-muted">Company: {reportData.employee_info.company}</p>
              </div>
              <div className="col-md-6">
                <div className="bg-light rounded p-3">
                  <h6 className="fw-semibold mb-2">Report Details</h6>
                  {reportData.report_type === 'daily' && reportData.report_date && (
                    <div className="fs-13">
                      <p className="mb-1 text-secondary">
                        Date:{' '}
                        {new Date(reportData.report_date.date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                      <p className="mb-1 text-secondary">Day: {reportData.report_date.weekday}</p>
                      <p className="mb-0 text-secondary">
                        Status:
                        <Badge className={`badge-soft-${getStatusColor(reportData.attendance_data?.status)} ms-2`}>
                          {capitalizeStatus(reportData.attendance_data?.status) || 'No Record'}
                        </Badge>
                      </p>
                    </div>
                  )}
                  {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.report_period && (
                    <div className="fs-13">
                      <p className="mb-1 text-secondary">
                        Period: {reportData.report_type === 'weekly' ? `${reportData.report_period.week_start} to ${reportData.report_period.week_end}` : `${reportData.report_period.start_date} to ${reportData.report_period.end_date}`}
                      </p>
                      <p className="mb-1 text-secondary">Working Days: {reportData.report_period.working_days}</p>
                      <p className="mb-0 text-secondary">Attendance: {reportData.summary?.attendance_percentage || '0%'}</p>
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

          {/* Daily Report Content */}
          {reportData.report_type === 'daily' && reportData.attendance_data && (
            <div className="row mb-4">
              <div className="col-12">
                <Card className="shadow-sm border border-light">
                  <CardHeader className="bg-white border-bottom border-light py-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <h6 className="mb-0 fw-semibold">Daily Attendance Details</h6>
                    <div className="d-flex gap-2">
                      <Button
                        variant="outline-danger"
                        size="sm"
                        className="d-flex align-items-center gap-1"
                        onClick={() => onExportDaily?.('pdf', reportData.employee_info.employee_id, reportData.report_date.date)}
                        style={{ height: '32px' }}
                      >
                        <IconifyIcon icon="solar:document-bold" className="fs-16" />
                        <span>PDF</span>
                      </Button>
                      <Button
                        variant="outline-success"
                        size="sm"
                        className="d-flex align-items-center gap-1"
                        onClick={() => onExportDaily?.('excel', reportData.employee_info.employee_id, reportData.report_date.date)}
                        style={{ height: '32px' }}
                      >
                        <IconifyIcon icon="solar:document-bold" className="fs-16" />
                        <span>Excel</span>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardBody>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <div className="mb-1">
                          <label className="form-label text-muted small mb-1">Check In</label>
                          <div className="fw-semibold text-dark fs-15">{reportData.attendance_data.clock_in}</div>
                          <small className="text-muted">Location: {reportData.attendance_data.check_in_location}</small>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="mb-1">
                          <label className="form-label text-muted small mb-1">Check Out</label>
                          <div className="fw-semibold text-dark fs-15">{reportData.attendance_data.clock_out}</div>
                          <small className="text-muted">Location: {reportData.attendance_data.check_out_location}</small>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="mb-1">
                          <label className="form-label text-muted small mb-1">Work Summary</label>
                          <div className="fw-semibold text-dark fs-15">{reportData.attendance_data.total_worked_hours}h</div>
                          <small className="text-muted">
                            Regular: {reportData.attendance_data.regular_hours}h | Overtime: {reportData.attendance_data.overtime_hours}h
                          </small>
                        </div>
                      </div>
                    </div>

                    {/* Notes for Daily Report */}
                    {reportData.attendance_data.notes && reportData.attendance_data.notes !== 'No notes available' && (
                      <div className="mt-4">
                        <h6 className="fw-semibold mb-2">Notes</h6>
                        <div className="bg-light rounded p-3">
                          <pre className="mb-0 fs-13" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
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
                            <Badge className={`badge-soft-${getStatusColor(record.status)} fs-11`}>{capitalizeStatus(record.status)}</Badge>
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
    </AppModal>
  )
}

export default EmployeeReportModal

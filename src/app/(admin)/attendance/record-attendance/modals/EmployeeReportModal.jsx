'use client'

import React, { useState, useEffect } from 'react'
import { Spinner, Card, CardHeader, CardBody, Badge, Button, Dropdown, Collapse } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'
import TableView from '@/components/table/TableView'
import DetailedAttendanceTable from '../components/DetailedAttendanceTable'
import SafeChart from '../components/SafeChart'
import { usePunchTimesTableConfig } from '../hooks/usePunchTimesTableConfig'
import { getEmployeeAttendanceChart } from '../utils/chartConfigs'
import { safeHref, parseLocalDate } from '../config/form.config'
// Worked time arrives as decimal hours; "0.40h" is not a duration anyone reads.
import { fmtDuration } from '@/components/dashboard/dashboardHelpers'

const EmployeeReportModal = ({
  show,
  onHide,
  reportData,
  loading = false,
  onNotesView,
  onExportReport,
  uiPermissions,
  submitting = false,
  onRefresh,
  // Bulk attendance editing in the Weekly/Monthly table (manual-attendance perms).
  canEditAttendance = false,
  manualAttendanceCan = {},
  companyId,
  onAttendanceSaved,
}) => {
  const { columns: punchTimesColumns } = usePunchTimesTableConfig()
  const [holidaysCollapsed, setHolidaysCollapsed] = useState(true)

  useEffect(() => {
    setHolidaysCollapsed(true)
  }, [reportData])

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
        disabled={submitting}
        className="arrow-none d-inline-flex align-items-center gap-1"
        style={{ height: '32px' }}
      >
        {submitting ? (
          <Spinner animation="border" size="sm" className="me-1" />
        ) : (
          <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
        )}
        {submitting ? 'Exporting...' : 'Export'}
        {!submitting && <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-14" />}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {canExportPdf && (
          <Dropdown.Item onClick={() => onExportReport?.(reportData.report_type, 'pdf', reportData.employee_info?.employee_id, targetDate)} disabled={submitting}>
            <IconifyIcon icon="solar:document-bold" className="me-2 text-danger fs-16 align-middle" />
            Export PDF
          </Dropdown.Item>
        )}
        {canExportExcel && (
          <Dropdown.Item onClick={() => onExportReport?.(reportData.report_type, 'excel', reportData.employee_info?.employee_id, targetDate)} disabled={submitting}>
            <IconifyIcon icon="solar:document-bold" className="me-2 text-success fs-16 align-middle" />
            Export Excel
          </Dropdown.Item>
        )}
      </Dropdown.Menu>
    </Dropdown>
  )

  const getInitials = (name) => {
    if (!name) return ''
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const formatDateDMY = (dateStr) => {
    if (!dateStr) return ''
    const parts = dateStr.split('T')[0].split('-')
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`
    }
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}/${month}/${year}`
  }

  const getPeriodDisplay = () => {
    if (!reportData?.report_period) return ''
    if (reportData.report_type === 'weekly') {
      const start = formatDateDMY(reportData.report_period.week_start)
      const end = formatDateDMY(reportData.report_period.week_end)
      return `${start} to ${end}`
    }
    const start = formatDateDMY(reportData.report_period.start_date)
    const end = formatDateDMY(reportData.report_period.end_date)
    return `${start} to ${end}`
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
      bodyClassName="report-modal-body"
      showSubmit={false}
      cancelLabel="Close"
      extraRight={exportDropdown}
      extraFooterContent={
        onRefresh && (
          <AppButton
            variant="outline-secondary"
            onClick={onRefresh}
            disabled={loading || submitting}
            loading={loading}
            icon="solar:restart-linear"
            type="button"
          >
            Refresh
          </AppButton>
        )
      }
    >
      <style>{`
        .report-modal-body {
          max-height: 75vh;
          overflow-y: auto;
          scrollbar-width: thin;
          padding: 20px 24px 20px 24px !important;
        }
        @media (max-width: 575.98px) {
          .report-modal-body {
            padding: 12px 14px !important;
          }
        }
        .report-modal-body::-webkit-scrollbar {
          width: 6px;
        }
        .report-modal-body::-webkit-scrollbar-track {
          background: transparent;
        }
        .report-modal-body::-webkit-scrollbar-thumb {
          background: var(--bs-border-color, #cbd5e1);
          border-radius: 4px;
        }
        .report-modal-body::-webkit-scrollbar-thumb:hover {
          background: var(--bs-text-muted, #94a3b8);
        }
        .border-md-start {
          border-left: 1px solid var(--tz-border-color, #e9ecef);
        }
        @media (max-width: 767.98px) {
          .border-md-start {
            border-left: 0 !important;
            border-top: 1px solid var(--tz-border-color, #e9ecef);
            padding-top: 1rem;
            margin-top: 0.5rem;
            padding-left: 0 !important;
          }
        }
      `}</style>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Loading employee {reportData?.report_type || 'attendance'} report...</p>
          <small className="text-muted">Fetching real-time data from API...</small>
        </div>
      ) : reportData ? (
        <div>
          {/* Employee Info & Report Overview Banner */}
          <div className="card border border-secondary-subtle shadow-sm mb-4">
            <div className="card-body p-3">
              <div className="row align-items-center g-3">
                <div className="col-md-6 d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                  <div className="avatar-lg bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 fw-bold fs-16" style={{ width: '48px', height: '48px', border: '1px solid rgba(var(--tz-primary-rgb), 0.12)' }}>
                    {getInitials(reportData.employee_info?.full_name)}
                  </div>
                  <div className="text-start min-w-0 flex-grow-1">
                    <h5 className="fw-bold mb-1 text-primary text-break">{reportData.employee_info?.full_name || 'Unknown Employee'}</h5>
                    <div className="d-flex flex-wrap gap-1 gap-sm-2 align-items-center fs-13 mb-1">
                      <span className="badge bg-soft-secondary text-secondary fw-semibold">ID: {reportData.employee_info?.employee_id || '—'}</span>
                      <span className="text-muted">•</span>
                      <span className="text-body fw-medium text-break">{reportData.employee_info?.department || '—'}</span>
                    </div>
                    <div className="text-muted fs-12 d-flex align-items-center gap-1 min-w-0">
                      <IconifyIcon icon="solar:buildings-broken" className="fs-14 flex-shrink-0" />
                      <span className="text-break">{reportData.employee_info?.company || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="col-md-6 text-start ps-md-4 border-md-start">
                  <div className="py-1">
                    <h6 className="fw-bold text-body mb-2 d-flex align-items-center gap-1.5">
                      <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
                      Report Overview
                    </h6>
                    {reportData.report_type === 'daily' && reportData.report_date && (() => {
                      const dailyLeaveUrl = safeHref(reportData.attendance_data?.leave_details?.link)
                      const dailyRegUrl = safeHref(reportData.attendance_data?.regularization_details?.link)
                      const parsedReportDate = parseLocalDate(reportData.report_date.date)
                      return (
                      <div className="row g-2 fs-13">
                        <div className="col-6 col-sm-5">
                          <span className="text-muted d-block small">Date</span>
                          <span className="text-body fw-medium">
                            {parsedReportDate
                              ? parsedReportDate.toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : reportData.report_date.date || '—'}
                          </span>
                        </div>
                        <div className="col-6 col-sm-3">
                          <span className="text-muted d-block small">Day</span>
                          <span className="text-body fw-medium">{reportData.report_date.weekday}</span>
                        </div>
                        <div className="col-12 col-sm-4">
                          <span className="text-muted d-block small mb-0.5">Status</span>
                          <div className="d-flex flex-column align-items-start gap-1">
                            {reportData.attendance_data?.leave_details?.applied_for_leave && (
                              dailyLeaveUrl ? (
                                <a
                                  href={dailyLeaveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 fw-semibold"
                                  style={{ fontSize: '11px', cursor: 'pointer' }}
                                >
                                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                                  <span>Applied for Leave</span>
                                </a>
                              ) : (
                                <span
                                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold"
                                  style={{ fontSize: '11px' }}
                                >
                                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                                  <span>Applied for Leave</span>
                                </span>
                              )
                            )}
                            {reportData.attendance_data?.regularization_details?.applied_for_regularization && (
                              dailyRegUrl ? (
                                <a
                                  href={dailyRegUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 fw-semibold"
                                  style={{ fontSize: '11px', cursor: 'pointer' }}
                                >
                                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                                  <span>Applied for Regularization</span>
                                </a>
                              ) : (
                                <span
                                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold"
                                  style={{ fontSize: '11px' }}
                                >
                                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                                  <span>Applied for Regularization</span>
                                </span>
                              )
                            )}
                            <StatusBadge value={reportData.attendance_data?.status || 'no_record'} />
                          </div>
                        </div>
                      </div>
                      )
                    })()}
                    {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.report_period && (
                      <div className="row g-2 fs-13">
                        <div className="col-12 col-sm-6">
                          <span className="text-muted d-block small">Period</span>
                          <span className="text-body fw-medium text-truncate d-block" title={getPeriodDisplay()}>
                            {getPeriodDisplay()}
                          </span>
                        </div>
                        <div className="col-6 col-sm-3">
                          <span className="text-muted d-block small">Working Days</span>
                          <span className="text-body fw-medium">{reportData.report_period.working_days}</span>
                        </div>
                        <div className="col-6 col-sm-3">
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
                <Card className="shadow-sm border border-secondary-subtle">
                  <CardHeader className="bg-body border-bottom border-secondary-subtle py-3">
                    <h6 className="mb-0 fw-semibold">Daily Attendance Details</h6>
                  </CardHeader>
                  <CardBody>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <div className="p-3 bg-body-tertiary rounded-3 border border-secondary-subtle h-100 text-start">
                          <span className="text-muted small fw-medium d-block mb-1">Check In</span>
                          <h4 className="fw-bold text-body mb-1">{reportData.attendance_data.clock_in}</h4>
                          <span className="text-secondary small d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:map-point-broken" className="fs-14" />
                            {reportData.attendance_data.check_in_location || 'N/A'}
                          </span>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="p-3 bg-body-tertiary rounded-3 border border-secondary-subtle h-100 text-start">
                          <span className="text-muted small fw-medium d-block mb-1">Check Out</span>
                          <h4 className="fw-bold text-body mb-1">{reportData.attendance_data.clock_out}</h4>
                          <span className="text-secondary small d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:map-point-broken" className="fs-14" />
                            {reportData.attendance_data.check_out_location || 'N/A'}
                          </span>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="p-3 bg-body-tertiary rounded-3 border border-secondary-subtle h-100 text-start">
                          <span className="text-muted small fw-medium d-block mb-1">Work Summary</span>
                          <h4 className="fw-bold text-body mb-1">{fmtDuration(reportData.attendance_data.total_worked_hours)}</h4>
                          <span className="text-secondary small">
                            Regular: {fmtDuration(reportData.attendance_data.regular_hours)} | Overtime: {fmtDuration(reportData.attendance_data.overtime_hours)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Notes for Daily Report */}
                    {reportData.attendance_data.notes && reportData.attendance_data.notes !== 'No notes available' && (
                      <div className="mt-4 text-start">
                        <h6 className="fw-bold text-body mb-2 d-flex align-items-center gap-1.5">
                          <IconifyIcon icon="solar:notes-broken" className="text-primary fs-16" />
                          Attendance Notes
                        </h6>
                        <div className="bg-body-tertiary rounded-3 p-3 border border-secondary-subtle">
                          <pre className="mb-0 text-body fs-13 lh-base" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                            {reportData.attendance_data.notes}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* Punch Details for Daily Report */}
                    {reportData.punch_details && (
                      <div className="mt-4">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <h6 className="fw-semibold mb-0">All Punch Times</h6>
                          <span className="text-muted fs-12">
                            {reportData.punch_details.total_punches ??
                              (reportData.punch_details.all_punch_times || []).length}{' '}
                            punches
                          </span>
                        </div>
                        {/* A read failure is not an empty day — saying so keeps a broken
                            punch read from looking like an employee who never punched. */}
                        {reportData.punch_details.punch_fetch_error && (
                          <div className="alert alert-warning py-2 px-3 fs-12 mb-2" role="alert">
                            {reportData.punch_details.punch_fetch_error}
                          </div>
                        )}
                        <TableView
                          data={reportData.punch_details.all_punch_times || []}
                          columns={punchTimesColumns}
                          showSerial={true}
                          striped={true}
                          bordered={true}
                          emptyText="No punch times recorded."
                        />
                      </div>
                    )}
                  </CardBody>
                </Card>
              </div>
            </div>
          )}

          {/* Summary Stats for Weekly/Monthly */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
            <div className="row g-2 g-sm-3 mb-4">
              <div className="col-6 col-md-4 col-lg-2">
                <div className="card h-100 border border-secondary-subtle shadow-none bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center justify-content-between gap-1 mb-2 min-w-0">
                    <span className="text-muted fw-medium fs-12 text-break">Present Days</span>
                    <div className="avatar-sm bg-success bg-opacity-10 text-success rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                      <IconifyIcon icon="solar:check-circle-broken" className="fs-15" />
                    </div>
                  </div>
                  <h4 className="fw-bold text-body mb-0 font-monospace">{reportData.summary.present_days || 0}</h4>
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg-2">
                <div className="card h-100 border border-secondary-subtle shadow-none bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center justify-content-between gap-1 mb-2 min-w-0">
                    <span className="text-muted fw-medium fs-12 text-break">Late Days</span>
                    <div className="avatar-sm bg-warning bg-opacity-10 text-warning rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                      <IconifyIcon icon="solar:clock-circle-broken" className="fs-15" />
                    </div>
                  </div>
                  <h4 className="fw-bold text-body mb-0 font-monospace">{reportData.summary.late_days || 0}</h4>
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg-2">
                <div className="card h-100 border border-secondary-subtle shadow-none bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center justify-content-between gap-1 mb-2 min-w-0">
                    <span className="text-muted fw-medium fs-12 text-break">Absent Days</span>
                    <div className="avatar-sm bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                      <IconifyIcon icon="solar:close-circle-broken" className="fs-15" />
                    </div>
                  </div>
                  <h4 className="fw-bold text-body mb-0 font-monospace">{reportData.summary.absent_days || 0}</h4>
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg-2">
                <div className="card h-100 border border-secondary-subtle shadow-none bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center justify-content-between gap-1 mb-2 min-w-0">
                    <span className="text-muted fw-medium fs-12 text-break">Half Days</span>
                    <div className="avatar-sm bg-info bg-opacity-10 text-info rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                      <IconifyIcon icon="solar:hourglass-line-broken" className="fs-15" />
                    </div>
                  </div>
                  <h4 className="fw-bold text-body mb-0 font-monospace">{reportData.summary.half_days || 0}</h4>
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg-2">
                <div className="card h-100 border border-secondary-subtle shadow-none bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center justify-content-between gap-1 mb-2 min-w-0">
                    <span className="text-muted fw-medium fs-12 text-break">On Leave</span>
                    <div className="avatar-sm bg-secondary bg-opacity-10 text-secondary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                      <IconifyIcon icon="solar:calendar-date-broken" className="fs-15" />
                    </div>
                  </div>
                  <h4 className="fw-bold text-body mb-0 font-monospace">{reportData.summary.on_leave_days || 0}</h4>
                </div>
              </div>
              <div className="col-6 col-md-4 col-lg-2">
                <div className="card h-100 border border-secondary-subtle shadow-none bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center justify-content-between gap-1 mb-2 min-w-0">
                    <span className="text-muted fw-medium fs-12 text-break">Total Hours</span>
                    <div className="avatar-sm bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '26px', height: '26px' }}>
                      <IconifyIcon icon="solar:alarm-broken" className="fs-15" />
                    </div>
                  </div>
                  <h4 className="fw-bold text-body mb-0 font-monospace text-break">{fmtDuration(reportData.time_summary?.total_worked_hours || 0)}</h4>
                </div>
              </div>
            </div>
          )}

          {/* Charts for Weekly/Monthly Reports */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.summary && (
            <div className="row mb-4">
              <div className="col-md-12">
                <Card className="shadow-sm border border-secondary-subtle">
                  <CardHeader className="bg-body border-bottom border-secondary-subtle py-3">
                    <h6 className="mb-0 fw-semibold">{reportData.report_type === 'weekly' ? 'Weekly' : 'Monthly'} Attendance Overview</h6>
                  </CardHeader>
                  <CardBody>
                    <div className="mx-auto" style={{ height: '320px', maxWidth: '600px', position: 'relative' }}>
                      <SafeChart chartConfig={getEmployeeAttendanceChart(reportData)} type="bar" height={320} />
                    </div>
                  </CardBody>
                </Card>
              </div>
            </div>
          )}

          {/* Time Summary Cards for Weekly/Monthly */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && reportData.time_summary && (
            <div className="row g-2 g-sm-3 mb-4">
              <div className="col-12 col-sm-4">
                <div className="card h-100 border border-secondary-subtle shadow-sm bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                    <div className="avatar-md bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '42px', height: '42px' }}>
                      <IconifyIcon icon="solar:clock-square-broken" className="fs-22" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-muted d-block small mb-0.5">Total Work Hours</span>
                      <h5 className="fw-bold text-body mb-0 font-monospace text-break">{fmtDuration(reportData.time_summary.total_worked_hours)}</h5>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-12 col-sm-4">
                <div className="card h-100 border border-secondary-subtle shadow-sm bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                    <div className="avatar-md bg-soft-success text-success rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '42px', height: '42px' }}>
                      <IconifyIcon icon="solar:history-broken" className="fs-22" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-muted d-block small mb-0.5">Average Daily Hours</span>
                      <h5 className="fw-bold text-body mb-0 font-monospace text-break">{fmtDuration(reportData.time_summary.average_daily_hours)}</h5>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-12 col-sm-4">
                <div className="card h-100 border border-secondary-subtle shadow-sm bg-body p-2 p-sm-3 rounded-3 text-start">
                  <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                    <div className="avatar-md bg-soft-warning text-warning rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '42px', height: '42px' }}>
                      <IconifyIcon icon="solar:hourglass-broken" className="fs-22" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-muted d-block small mb-0.5">Overtime Hours</span>
                      <h5 className="fw-bold text-body mb-0 font-monospace text-break">{fmtDuration(reportData.time_summary.total_overtime_hours)}</h5>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Holiday Details for Weekly/Monthly */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') &&
            reportData.holiday_details &&
            reportData.holiday_details.holiday_list &&
            reportData.holiday_details.holiday_list.length > 0 && (
              <Card className="mb-4 shadow-sm border border-secondary-subtle">
                <CardHeader
                  className={`bg-body py-3 d-flex justify-content-between align-items-center cursor-pointer ${!holidaysCollapsed ? 'border-bottom border-secondary-subtle' : 'border-bottom-0'}`}
                  onClick={() => setHolidaysCollapsed(!holidaysCollapsed)}
                  style={{ cursor: 'pointer', userSelect: 'none' }}
                >
                  <h6 className="mb-0 fw-semibold text-body d-flex align-items-center gap-1.5">
                    <IconifyIcon icon="solar:umbrella-broken" className="text-warning fs-18" />
                    Holidays ({reportData.holiday_details.total_holidays})
                  </h6>
                  <IconifyIcon
                    icon={holidaysCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                    className="fs-18 text-secondary"
                  />
                </CardHeader>
                <Collapse in={!holidaysCollapsed}>
                  <div>
                    <CardBody>
                      <div className="row g-3">
                        {reportData.holiday_details.holiday_list.map((holiday, idx) => (
                          <div key={idx} className="col-md-6">
                            <div className="d-flex align-items-center p-2 rounded bg-body-tertiary border border-secondary-subtle">
                              <div className="avatar-sm bg-warning bg-opacity-10 text-warning rounded-circle me-3 d-flex align-items-center justify-content-center p-2" style={{ width: '36px', height: '36px', minWidth: '36px' }}>
                                <IconifyIcon icon="solar:umbrella-broken" className="fs-18" />
                              </div>
                              <div className="text-start">
                                <div className="fw-semibold fs-13 text-body">{holiday.name}</div>
                                <small className="text-muted">
                                  {holiday.date} ({holiday.type})
                                </small>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardBody>
                  </div>
                </Collapse>
              </Card>
            )}

          {/* Detailed Records Table */}
          {(reportData.report_type === 'weekly' || reportData.report_type === 'monthly') && (
            <DetailedAttendanceTable
              reportType={reportData.report_type}
              dailyAttendance={reportData.daily_attendance}
              detailedAttendance={reportData.detailed_attendance}
              onNotesView={onNotesView}
              canEdit={canEditAttendance}
              can={manualAttendanceCan}
              employeeId={reportData.employee_info?.employee_id}
              companyId={companyId}
              leavePolicies={reportData.employee_eligible_leave_policies}
              onSaved={onAttendanceSaved}
            />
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

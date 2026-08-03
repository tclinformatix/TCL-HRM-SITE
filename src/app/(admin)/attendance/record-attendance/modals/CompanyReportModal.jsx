'use client'

import React from 'react'
import { Spinner, Card, CardHeader, CardBody } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SafeChart from '../components/SafeChart'
import { getAttendanceDistributionChart, getProductivityChart } from '../utils/chartConfigs'

const CompanyReportModal = ({
  show,
  onHide,
  companyReportData,
  loading = false,
}) => {
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <span>
          <IconifyIcon icon="solar:building-broken" className="me-2 text-primary align-middle" />
          Company Attendance Report
        </span>
      }
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
    >
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Loading company report...</p>
        </div>
      ) : companyReportData ? (
        <div>
          {/* Company Info with Filter Context */}
          <div className="mb-4">
            <div className="row">
              <div className="col-md-6">
                <h5 className="text-primary fw-semibold">{companyReportData.company_info.name}</h5>
                <p className="text-muted mb-1">Location: {companyReportData.company_info.location}</p>
                <p className="text-muted mb-1">Department: {companyReportData.company_info.department}</p>
                <p className="text-muted">
                  Date:{' '}
                  {new Date(companyReportData.company_info.report_date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
              <div className="col-md-6">
                <div className="bg-light rounded p-3">
                  <h6 className="fw-semibold mb-2">Report Filters Applied</h6>
                  {companyReportData.company_info.filters_applied && (
                    <div className="fs-13">
                      <p className="mb-1 text-secondary">Company: {companyReportData.company_info.filters_applied.company}</p>
                      <p className="mb-1 text-secondary">Location: {companyReportData.company_info.filters_applied.location}</p>
                      <p className="mb-1 text-secondary">Department: {companyReportData.company_info.filters_applied.department}</p>
                      {companyReportData.company_info.filters_applied.status !== 'All Status' && (
                        <p className="mb-1 text-secondary">Status: {companyReportData.company_info.filters_applied.status}</p>
                      )}
                      {companyReportData.company_info.filters_applied.search !== 'No Search' && (
                        <p className="mb-1 text-secondary">Search: {companyReportData.company_info.filters_applied.search}</p>
                      )}
                    </div>
                  )}
                  <hr className="my-2" />
                  <div className="d-flex justify-content-between fs-13">
                    <span>Total Employees: <strong>{companyReportData.summary.total_employees}</strong></span>
                    <span>Attendance Rate: <strong className="text-success">{companyReportData.summary.attendance_percentage}%</strong></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Stats Cards */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-2">
              <div className="text-center p-3 bg-success bg-opacity-10 rounded border border-success border-opacity-10">
                <h4 className="text-success fw-bold mb-1">{companyReportData.summary.present_count}</h4>
                <small className="text-muted fw-medium">Present</small>
              </div>
            </div>
            <div className="col-6 col-md-2">
              <div className="text-center p-3 bg-warning bg-opacity-10 rounded border border-warning border-opacity-10">
                <h4 className="text-warning fw-bold mb-1">{companyReportData.summary.late_count}</h4>
                <small className="text-muted fw-medium">Late</small>
              </div>
            </div>
            <div className="col-6 col-md-2">
              <div className="text-center p-3 bg-danger bg-opacity-10 rounded border border-danger border-opacity-10">
                <h4 className="text-danger fw-bold mb-1">{companyReportData.summary.absent_count}</h4>
                <small className="text-muted fw-medium">Absent</small>
              </div>
            </div>
            <div className="col-6 col-md-2">
              <div className="text-center p-3 bg-info bg-opacity-10 rounded border border-info border-opacity-10">
                <h4 className="text-info fw-bold mb-1">{companyReportData.summary.half_day_count}</h4>
                <small className="text-muted fw-medium">Half Day</small>
              </div>
            </div>
            <div className="col-6 col-md-2">
              <div className="text-center p-3 bg-secondary bg-opacity-10 rounded border border-secondary border-opacity-10">
                <h4 className="text-secondary fw-bold mb-1">{companyReportData.summary.on_leave_count}</h4>
                <small className="text-muted fw-medium">On Leave</small>
              </div>
            </div>
            <div className="col-6 col-md-2">
              <div className="text-center p-3 bg-primary bg-opacity-10 rounded border border-primary border-opacity-10">
                <h4 className="text-primary fw-bold mb-1">{companyReportData.hourly_summary.total_overtime}h</h4>
                <small className="text-muted fw-medium">Overtime</small>
              </div>
            </div>
          </div>

          {/* Enhanced Charts Section */}
          <div className="row g-4 mb-4">
            <div className="col-md-6">
              <Card className="h-100 shadow-sm border border-light">
                <CardHeader className="bg-white border-bottom border-light py-3">
                  <h6 className="mb-0 fw-semibold">Attendance Distribution</h6>
                </CardHeader>
                <CardBody>
                  <SafeChart chartConfig={getAttendanceDistributionChart(companyReportData)} type="doughnut" height={350} />
                </CardBody>
              </Card>
            </div>
            <div className="col-md-6">
              <Card className="h-100 shadow-sm border border-light">
                <CardHeader className="bg-white border-bottom border-light py-3">
                  <h6 className="mb-0 fw-semibold">Productivity Metrics</h6>
                </CardHeader>
                <CardBody>
                  <SafeChart chartConfig={getProductivityChart(companyReportData)} type="polarArea" height={350} />
                </CardBody>
              </Card>
            </div>
          </div>

          {/* Work Hours Summary */}
          <Card className="shadow-sm border border-light">
            <CardHeader className="bg-white border-bottom border-light py-3">
              <h6 className="mb-0 fw-semibold">Work Hours Summary</h6>
            </CardHeader>
            <CardBody>
              <div className="row text-center g-3">
                <div className="col-6 col-md-3">
                  <div className="p-2">
                    <h4 className="text-primary fw-bold">{companyReportData.hourly_summary.total_hours}h</h4>
                    <p className="text-muted mb-0 fs-13">Total Hours Worked</p>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-2">
                    <h4 className="text-success fw-bold">{companyReportData.hourly_summary.average_hours}h</h4>
                    <p className="text-muted mb-0 fs-13">Average Hours/Employee</p>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-2">
                    <h4 className="text-warning fw-bold">{companyReportData.hourly_summary.total_overtime}h</h4>
                    <p className="text-muted mb-0 fs-13">Total Overtime</p>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-2">
                    <h4 className="text-info fw-bold">{companyReportData.summary.attendance_percentage}%</h4>
                    <p className="text-muted mb-0 fs-13">Attendance Rate</p>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      ) : (
        <div className="text-center py-5">
          <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
          <h5 className="text-muted">No Report Data</h5>
        </div>
      )}
    </AppModal>
  )
}

export default CompanyReportModal

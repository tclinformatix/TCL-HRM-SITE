'use client'

import React from 'react'
import { Card, CardBody } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ReportSelectionModal = ({
  show,
  onHide,
  selectedEmployeeForReport = '',
  employeeData = [],
  selectedDate = '',
  onSelectReportType,
}) => {
  const getEmployeeName = () => {
    const employee = employeeData.find((emp) => emp.employee_id === selectedEmployeeForReport)
    return employee?.employee_full_name || selectedEmployeeForReport || 'Unknown'
  }

  const formattedDateShort = new Date(selectedDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })

  const formattedDateLong = new Date(selectedDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const formattedMonthYear = new Date(selectedDate).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Select Report Type"
      size="lg"
      showSubmit={false}
      cancelLabel="Cancel"
    >
      <div className="text-center mb-4">
        <IconifyIcon icon="solar:user-check-broken" className="fs-48 text-primary mb-3" />
        <h5>Employee: {getEmployeeName()}</h5>
        <p className="text-muted">Choose the type of attendance report you want to view</p>
      </div>

      <div className="row g-3">
        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-light"
            onClick={() => onSelectReportType('daily')}
            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-light')
              e.currentTarget.classList.add('border-primary')
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-primary')
              e.currentTarget.classList.add('border-light')
            }}
          >
            <CardBody className="text-center p-3">
              <IconifyIcon icon="solar:calendar-broken" className="fs-40 text-primary mb-3" />
              <h6 className="mb-2 fw-semibold">Daily Report</h6>
              <p className="text-muted small mb-0">
                View attendance details for {formattedDateLong}
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-light"
            onClick={() => onSelectReportType('weekly')}
            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-light')
              e.currentTarget.classList.add('border-success')
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-success')
              e.currentTarget.classList.add('border-light')
            }}
          >
            <CardBody className="text-center p-3">
              <IconifyIcon icon="solar:calendar-linear" className="fs-40 text-success mb-3" />
              <h6 className="mb-2 fw-semibold">Weekly Report</h6>
              <p className="text-muted small mb-0">
                View weekly summary for the week containing {formattedDateShort}
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-light"
            onClick={() => onSelectReportType('monthly')}
            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-light')
              e.currentTarget.classList.add('border-warning')
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-warning')
              e.currentTarget.classList.add('border-light')
            }}
          >
            <CardBody className="text-center p-3">
              <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-warning mb-3" />
              <h6 className="mb-2 fw-semibold">Monthly Report</h6>
              <p className="text-muted small mb-0">
                View comprehensive monthly report for {formattedMonthYear}
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-light"
            onClick={() => onSelectReportType('custom_range')}
            style={{ cursor: 'pointer', transition: 'all 0.2s' }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-light')
              e.currentTarget.classList.add('border-info')
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-info')
              e.currentTarget.classList.add('border-light')
            }}
          >
            <CardBody className="text-center p-3">
              <IconifyIcon icon="solar:calendar-search-broken" className="fs-40 text-info mb-3" />
              <h6 className="mb-2 fw-semibold">Custom Range</h6>
              <p className="text-muted small mb-0">
                Export attendance data for a custom date range with PDF/Excel options
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </AppModal>
  )
}

export default ReportSelectionModal

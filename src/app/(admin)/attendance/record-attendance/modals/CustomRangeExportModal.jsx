'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect, useRef } from 'react'
import { Row, Col, Form, Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import ExportDropdown from '@/components/ui/ExportDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { todayDhaka } from '@/utils/dhakaDate'
import { parseLocalDate, resolveAttendanceExportContext } from '../config/form.config'
const CustomRangeExportModal = ({
  show,
  onHide,
  customRangeType = 'employee', // 'employee' or 'company'
  selectedEmployeeForReport = '',
  employeeData = [],
  companies = [],
  selectedCompany = '',
  uiPermissions = {},
  onSubmit,
  submitting = false,
  selectedLocation = '',
  locations = [],
  selectedDepartment = '',
  departments = [],
}) => {
  const todayStr = todayDhaka()
  const wasOpenRef = useRef(false)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    if (show && !wasOpenRef.current) {
      setStartDate('')
      setEndDate('')
    }
    wasOpenRef.current = Boolean(show)
  }, [show])

  const handleStartDateChange = (val) => {
    setStartDate(val)
    if (!val) {
      setEndDate('')
    } else if (endDate && val > endDate) {
      setEndDate(val)
    }
  }

  const handleEndDateChange = (val) => {
    if (val && startDate && val < startDate) {
      setStartDate(val)
    }
    setEndDate(val)
  }

  const isFutureDate = Boolean((startDate && startDate > todayStr) || (endDate && endDate > todayStr))
  const isInvalidRange = Boolean(isFutureDate || (startDate && endDate && startDate > endDate))
  const canExportPdf = Boolean(uiPermissions?.canExport)
  const canExportExcel = Boolean(uiPermissions?.canExportExcel)

  const handleExportClick = (formatType) => {
    if (!startDate || !endDate || isInvalidRange) return
    onSubmit({
      startDate,
      endDate,
      format: formatType,
    })
  }

  const exportDropdown = (
    <ExportDropdown
      onExport={handleExportClick}
      can={{ export: canExportPdf, excel_export: canExportExcel }}
      exportFormat={submitting ? 'exporting' : null}
      disabled={!startDate || !endDate || isInvalidRange}
      label={submitting ? 'Exporting...' : 'Export'}
      pill={false}
    />
  )

  const employeeObj = employeeData.find((emp) => emp.employee_id === selectedEmployeeForReport || emp.employee === selectedEmployeeForReport)
  const { companyName, locationName, departmentName } = resolveAttendanceExportContext({
    companies,
    selectedCompany,
    locations,
    selectedLocation,
    departments,
    selectedDepartment,
    companyFallback: employeeObj?.employee_company || employeeObj?.employee_company_name || 'Selected Company',
  })
  
  const getEmployeeName = () => {
    return employeeObj?.employee_full_name || employeeObj?.employee_name || selectedEmployeeForReport || 'Unknown'
  }

  const parsedStart = parseLocalDate(startDate)
  const parsedEnd = parseLocalDate(endDate)
  const durationDays =
    parsedStart && parsedEnd
      ? Math.round((parsedEnd - parsedStart) / (1000 * 60 * 60 * 24)) + 1
      : 0

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Custom Range Export - ${customRangeType === 'employee' ? 'Employee' : 'Company'}`}
      showSubmit={false}
      cancelLabel="Close"
      extraRight={exportDropdown}
      scrollable={false}
    >
      <div className="text-center mb-4">
        <IconifyIcon
          icon={customRangeType === 'employee' ? 'solar:user-broken' : 'solar:building-broken'}
          className="fs-48 text-primary mb-3"
        />
        <h5>Export {customRangeType === 'employee' ? 'Employee' : 'Company'} Custom Range Report</h5>
      </div>

      {/* Info panel */}
      <div className="bg-body-tertiary rounded p-3 mb-4 fs-13">
        <div className="row text-start g-2">
          <div className="col-6"><strong>Company:</strong></div>
          <div className="col-6">{companyName}</div>
          
          {customRangeType === 'employee' ? (
            <>
              <div className="col-6"><strong>Employee:</strong></div>
              <div className="col-6">{getEmployeeName()}</div>
            </>
          ) : (
            <>
              <div className="col-6"><strong>Location:</strong></div>
              <div className="col-6">{locationName}</div>
              <div className="col-6"><strong>Department:</strong></div>
              <div className="col-6">{departmentName}</div>
            </>
          )}
        </div>
      </div>

      {/* Date Range Selection */}
      <Row className="mb-4">
        <Col md={6}>
          <Form.Group>
            <Form.Label>Start Date</Form.Label>
            <UniversalDatePicker
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              max={endDate || todayStr}
              required
            />
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group>
            <Form.Label>End Date</Form.Label>
            <UniversalDatePicker
              type="date"
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              min={startDate || undefined}
              max={todayStr}
              disabled={!startDate}
              required
            />
          </Form.Group>
        </Col>
      </Row>



      {isInvalidRange && (
        <Alert variant="warning" className="mb-3 py-2 fs-13">
          {isFutureDate
            ? 'Start and end dates cannot be in the future.'
            : 'End date cannot be earlier than start date.'}
        </Alert>
      )}

      {/* Date Range Info */}
      {parsedStart && parsedEnd && !isInvalidRange && (
        <Alert variant="info" className="mb-0">
          <div className="d-flex fs-13">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 flex-shrink-0" />
            <div>
              <strong>Selected Range: </strong>
              {parsedStart.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}{' '}
              to{' '}
              {parsedEnd.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
              <br />
              <small>Duration: {durationDays} days</small>
            </div>
          </div>
        </Alert>
      )}
    </AppModal>
  )
}

export default CustomRangeExportModal

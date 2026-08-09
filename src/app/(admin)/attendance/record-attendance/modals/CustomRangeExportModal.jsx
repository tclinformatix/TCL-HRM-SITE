'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Card, CardBody, Row, Col, Form, Alert, Dropdown, Button, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    if (show) {
      setStartDate('')
      setEndDate('')
    }
  }, [show])

  const canExportPdf = uiPermissions?.canExport || false
  const canExportExcel = uiPermissions?.canExportExcel || false
  const showExport = canExportPdf || canExportExcel

  const handleExportClick = (formatType) => {
    if (!startDate || !endDate) return
    onSubmit({
      startDate,
      endDate,
      format: formatType,
    })
  }

  const exportDropdown = showExport && (
    <Dropdown className="custom-export-dropdown">
      <Dropdown.Toggle
        as={Button}
        variant="outline-primary"
        size="sm"
        className="arrow-none d-inline-flex align-items-center gap-1"
        style={{ height: '32px' }}
        disabled={!startDate || !endDate || submitting}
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
          <Dropdown.Item onClick={() => handleExportClick('pdf')} disabled={submitting}>
            <IconifyIcon icon="solar:document-bold" className="me-2 text-danger fs-16 align-middle" />
            Export PDF
          </Dropdown.Item>
        )}
        {canExportExcel && (
          <Dropdown.Item onClick={() => handleExportClick('excel')} disabled={submitting}>
            <IconifyIcon icon="solar:document-bold" className="me-2 text-success fs-16 align-middle" />
            Export Excel
          </Dropdown.Item>
        )}
      </Dropdown.Menu>
    </Dropdown>
  )

  const companyName = companies.find((c) => c && c.id && c.id.toString() === selectedCompany?.toString())?.name || 'Selected Company'
  const locationName = locations.find((l) => l && (l.value?.toString() === selectedLocation?.toString() || l.id?.toString() === selectedLocation?.toString()))?.label || 'All Locations'
  const departmentName = departments.find((d) => d && (d.value?.toString() === selectedDepartment?.toString() || d.id?.toString() === selectedDepartment?.toString()))?.label || 'All Departments'
  
  const getEmployeeName = () => {
    const employee = employeeData.find((emp) => emp.employee_id === selectedEmployeeForReport)
    return employee?.employee_full_name || selectedEmployeeForReport || 'Unknown'
  }

  const durationDays = startDate && endDate
    ? Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1
    : 0

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Custom Range Export - ${customRangeType === 'employee' ? 'Employee' : 'Company'}`}
      showFooter={false}
    >
      <div className="text-center mb-4">
        <IconifyIcon
          icon={customRangeType === 'employee' ? 'solar:user-broken' : 'solar:building-broken'}
          className="fs-48 text-primary mb-3"
        />
        <h5>Export {customRangeType === 'employee' ? 'Employee' : 'Company'} Custom Range Report</h5>
      </div>

      {/* Info panel */}
      <div className="bg-light rounded p-3 mb-4 fs-13">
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
              onChange={(e) => setStartDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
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
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate}
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </Form.Group>
        </Col>
      </Row>



      {/* Date Range Info */}
      {startDate && endDate && (
        <Alert variant="info" className="mb-0">
          <div className="d-flex fs-13">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 flex-shrink-0" />
            <div>
              <strong>Selected Range: </strong>
              {new Date(startDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}{' '}
              to{' '}
              {new Date(endDate).toLocaleDateString('en-US', {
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

export default CustomRangeExportModal

'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardBody, Row, Col, Form, Alert } from 'react-bootstrap'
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
}) => {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [format, setFormat] = useState('pdf')

  useEffect(() => {
    if (show) {
      setStartDate('')
      setEndDate('')
      const defaultFormat = uiPermissions.canExport ? 'pdf' : uiPermissions.canExportExcel ? 'excel' : 'pdf'
      setFormat(defaultFormat)
    }
  }, [show, uiPermissions])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!startDate || !endDate) return
    onSubmit({
      startDate,
      endDate,
      format,
    })
  }

  const companyName = companies.find((c) => c && c.id && c.id.toString() === selectedCompany?.toString())?.name || 'Selected Company'
  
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
      onSubmit={handleSubmit}
      submitLabel={`Export ${format.toUpperCase()}`}
      submitVariant={format === 'pdf' ? 'danger' : 'success'}
      submitDisabled={!startDate || !endDate || submitting}
      submitting={submitting}
      submitIcon={<IconifyIcon icon="solar:download-broken" className="me-1" />}
    >
      <div className="text-center mb-4">
        <IconifyIcon
          icon={customRangeType === 'employee' ? 'solar:user-broken' : 'solar:building-broken'}
          className="fs-48 text-primary mb-3"
        />
        <h5>Export {customRangeType === 'employee' ? 'Employee' : 'Company'} Custom Range Report</h5>
        {customRangeType === 'employee' && selectedEmployeeForReport && (
          <p className="text-muted">
            Employee: <strong>{getEmployeeName()}</strong>
          </p>
        )}
        {customRangeType === 'company' && (
          <p className="text-muted">
            Company: <strong>{companyName}</strong>
          </p>
        )}
      </div>

      {/* Date Range Selection */}
      <Row className="mb-4">
        <Col md={6}>
          <Form.Group>
            <Form.Label>Start Date</Form.Label>
            <Form.Control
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
            <Form.Control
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

      {/* Format Selection */}
      <div className="mb-4">
        <h6 className="mb-3 fw-semibold fs-14">Select Export Format</h6>
        <div className="row g-3">
          {uiPermissions.canExport && (
            <div className="col-6">
              <Card
                className={`h-100 cursor-pointer border-2 ${format === 'pdf' ? 'border-danger bg-danger bg-opacity-10' : 'border-light'}`}
                onClick={() => setFormat('pdf')}
              >
                <CardBody className="text-center p-3">
                  <IconifyIcon icon="solar:file-text-broken" className="fs-40 text-danger mb-2" />
                  <h6 className="mb-1">PDF Report</h6>
                  <small className="text-muted">Formatted document</small>
                  {format === 'pdf' && (
                    <div className="mt-2">
                      <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-20" />
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          )}
          {uiPermissions.canExportExcel && (
            <div className="col-6">
              <Card
                className={`h-100 cursor-pointer border-2 ${format === 'excel' ? 'border-success bg-success bg-opacity-10' : 'border-light'}`}
                onClick={() => setFormat('excel')}
              >
                <CardBody className="text-center p-3">
                  <IconifyIcon icon="solar:file-excel-broken" className="fs-40 text-success mb-2" />
                  <h6 className="mb-1">Excel Report</h6>
                  <small className="text-muted">Spreadsheet data</small>
                  {format === 'excel' && (
                    <div className="mt-2">
                      <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-20" />
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          )}
        </div>
      </div>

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
    </AppModal>
  )
}

export default CustomRangeExportModal

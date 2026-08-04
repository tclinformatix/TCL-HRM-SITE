'use client'

import React from 'react'
import { Card, CardBody, Alert, Dropdown, Button, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CompanyExportModal = ({
  show,
  onHide,
  exportReportType = 'daily',
  companies = [],
  selectedCompany = '',
  selectedDate = '',
  uiPermissions = {},
  onSubmit,
  submitting = false,
  selectedLocation = '',
  locations = [],
  selectedDepartment = '',
  departments = [],
  selectedStatus = '',
}) => {
  const canExportPdf = uiPermissions?.canExport || false
  const canExportExcel = uiPermissions?.canExportExcel || false
  const showExport = canExportPdf || canExportExcel

  const handleExportClick = (formatType) => {
    onSubmit({ format: formatType })
  }

  const exportDropdown = showExport && (
    <Dropdown className="custom-export-dropdown">
      <Dropdown.Toggle
        as={Button}
        variant="outline-primary"
        size="sm"
        className="arrow-none d-inline-flex align-items-center gap-1"
        style={{ height: '32px' }}
        disabled={submitting}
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

  const companyName = companies.find((c) => c && c.id && c.id.toString() === selectedCompany?.toString())?.name || 'Unknown Company'
  const locationName = locations.find((l) => l && (l.value?.toString() === selectedLocation?.toString() || l.id?.toString() === selectedLocation?.toString()))?.label || 'All Locations'
  const departmentName = departments.find((d) => d && (d.value?.toString() === selectedDepartment?.toString() || d.id?.toString() === selectedDepartment?.toString()))?.label || 'All Departments'
  const statusLabel = selectedStatus ? (selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1).toLowerCase()) : 'All Statuses'

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Export Company ${exportReportType === 'daily' ? 'Daily' : 'Monthly'} Report`}
      showFooter={false}
    >
      <div className="text-center">
        <IconifyIcon
          icon={exportReportType === 'daily' ? 'solar:calendar-broken' : 'solar:document-text-broken'}
          className="fs-48 text-success mb-3"
        />
        <h5>Company {exportReportType === 'daily' ? 'Daily' : 'Monthly'} Report</h5>
        <p className="text-muted mb-4">
          Export {exportReportType} attendance report for <strong>{companyName}</strong>
        </p>

        {/* Info panel */}
        <div className="bg-light rounded p-3 mb-3">
          <div className="row text-start fs-13 g-2">
            <div className="col-6"><strong>Company:</strong></div>
            <div className="col-6">{companyName}</div>
            <div className="col-6"><strong>Report Type:</strong></div>
            <div className="col-6">{exportReportType === 'daily' ? 'Daily Attendance' : 'Monthly Summary'}</div>
            <div className="col-6"><strong>Date:</strong></div>
            <div className="col-6">
              {exportReportType === 'daily'
                ? new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                : new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </div>
            <div className="col-6"><strong>Location:</strong></div>
            <div className="col-6">{locationName}</div>
            <div className="col-6"><strong>Department:</strong></div>
            <div className="col-6">{departmentName}</div>
            {exportReportType === 'daily' && (
              <>
                <div className="col-6"><strong>Status Filter:</strong></div>
                <div className="col-6">{statusLabel}</div>
              </>
            )}
          </div>
        </div>

        <Alert variant="info" className="text-start">
          <div className="d-flex fs-13">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 flex-shrink-0" />
            <div>
              <strong>Export Details:</strong>
              <br />
              <small>
                The exported report will include {exportReportType} attendance data based on your current filter settings.
              </small>
            </div>
          </div>
        </Alert>
      </div>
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

export default CompanyExportModal

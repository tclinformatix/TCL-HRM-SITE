'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardBody, Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MonthlyExportModal = ({
  show,
  onHide,
  monthlyExportSubtype = 'summarized', // 'summarized' or 'calendar'
  companies = [],
  selectedCompany = '',
  selectedDate = '',
  filteredAndSearchedRecords = [],
  uiPermissions = {},
  onSubmit,
  submitting = false,
}) => {
  const [format, setFormat] = useState('pdf')

  useEffect(() => {
    if (show) {
      const defaultFormat = uiPermissions.canExport ? 'pdf' : uiPermissions.canExportExcel ? 'excel' : 'pdf'
      setFormat(defaultFormat)
    }
  }, [show, uiPermissions])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ format })
  }

  const companyName = companies.find((c) => c && c.id && c.id.toString() === selectedCompany?.toString())?.name || 'Unknown Company'
  const recordCount = filteredAndSearchedRecords.length

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Export Monthly Report - ${monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'}`}
      onSubmit={handleSubmit}
      submitLabel={`Export ${format.toUpperCase()}`}
      submitVariant={format === 'pdf' ? 'danger' : 'success'}
      submitDisabled={submitting}
      submitting={submitting}
      submitIcon={<IconifyIcon icon="solar:download-broken" className="me-1" />}
    >
      <div className="text-center">
        <IconifyIcon
          icon={monthlyExportSubtype === 'summarized' ? 'solar:document-text-broken' : 'solar:calendar-broken'}
          className="fs-48 text-success mb-3"
        />
        <h5>Monthly {monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'} Report</h5>
        <p className="text-muted mb-4">
          Export monthly {monthlyExportSubtype} attendance report for <strong>{companyName}</strong>
        </p>

        {/* Info panel */}
        <div className="bg-light rounded p-3 mb-3">
          <div className="row text-start fs-13 g-2">
            <div className="col-6"><strong>Company:</strong></div>
            <div className="col-6">{companyName}</div>
            <div className="col-6"><strong>Report Type:</strong></div>
            <div className="col-6">Monthly {monthlyExportSubtype === 'summarized' ? 'Summarized' : 'Calendar'}</div>
            <div className="col-6"><strong>Month:</strong></div>
            <div className="col-6">{new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
            <div className="col-6"><strong>Records:</strong></div>
            <div className="col-6">{recordCount} employee{recordCount !== 1 ? 's' : ''}</div>
          </div>
        </div>

        {/* Format Cards */}
        <div className="row g-3 mb-4">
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

        <Alert variant="info" className="text-start">
          <div className="d-flex fs-13">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 flex-shrink-0" />
            <div>
              <strong>Export Details:</strong>
              <br />
              <small>
                The exported {format.toUpperCase()} report will include monthly {monthlyExportSubtype} attendance data for{' '}
                {recordCount} employee{recordCount !== 1 ? 's' : ''} based on your current filter settings.
              </small>
            </div>
          </div>
        </Alert>
      </div>
    </AppModal>
  )
}

export default MonthlyExportModal

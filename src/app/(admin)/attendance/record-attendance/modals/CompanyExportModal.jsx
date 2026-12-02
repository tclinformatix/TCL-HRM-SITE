'use client'

import React from 'react'
import { Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import ExportDropdown from '@/components/ui/ExportDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { parseLocalDate, resolveAttendanceExportContext } from '../config/form.config'

const REPORT_MODE_CONFIG = {
  daily: {
    modalTitle: 'Export Company Daily Report',
    heading: 'Company Daily Report',
    icon: 'solar:calendar-broken',
    summaryKind: 'daily',
    reportTypeLabel: 'Daily Attendance',
    dateLabel: 'Date:',
    showStatus: true,
    formatDate: (parsedDate) =>
      parsedDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
  },
  monthly: {
    modalTitle: 'Export Company Monthly Report',
    heading: 'Company Monthly Report',
    icon: 'solar:document-text-broken',
    summaryKind: 'monthly',
    reportTypeLabel: 'Monthly Summary',
    dateLabel: 'Date:',
    showStatus: false,
    formatDate: (parsedDate) =>
      parsedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  },
  summarized: {
    modalTitle: 'Export Monthly Report - Summarized',
    heading: 'Monthly Summarized Report',
    icon: 'solar:document-text-broken',
    summaryKind: 'monthly summarized',
    reportTypeLabel: 'Monthly Summarized',
    dateLabel: 'Month:',
    showStatus: true,
    formatDate: (parsedDate) =>
      parsedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  },
  calendar: {
    modalTitle: 'Export Monthly Report - Calendar',
    heading: 'Monthly Calendar Report',
    icon: 'solar:calendar-broken',
    summaryKind: 'monthly calendar',
    reportTypeLabel: 'Monthly Calendar',
    dateLabel: 'Month:',
    showStatus: true,
    formatDate: (parsedDate) =>
      parsedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  },
}

const CompanyExportModal = ({
  show,
  onHide,
  reportMode,
  exportReportType = 'daily',
  monthlyExportSubtype,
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
  const resolvedMode = reportMode || monthlyExportSubtype || exportReportType || 'daily'
  const modeConfig = REPORT_MODE_CONFIG[resolvedMode] || REPORT_MODE_CONFIG.daily

  const canExportPdf = Boolean(uiPermissions?.canExport)
  const canExportExcel = Boolean(uiPermissions?.canExportExcel)

  const exportDropdown = (
    <ExportDropdown
      onExport={(format) => onSubmit?.({ format })}
      can={{ export: canExportPdf, excel_export: canExportExcel }}
      exportFormat={submitting ? 'exporting' : null}
      label={submitting ? 'Exporting...' : 'Export'}
      pill={false}
    />
  )

  const { companyName, locationName, departmentName, statusLabel } = resolveAttendanceExportContext({
    companies,
    selectedCompany,
    locations,
    selectedLocation,
    departments,
    selectedDepartment,
    selectedStatus,
  })

  const parsedDate = parseLocalDate(selectedDate)
  const formattedDate = parsedDate ? modeConfig.formatDate(parsedDate) : selectedDate || '—'

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={modeConfig.modalTitle}
      showSubmit={false}
      cancelLabel="Close"
      extraRight={exportDropdown}
    >
      <div className="text-center">
        <IconifyIcon icon={modeConfig.icon} className="fs-48 text-success mb-3" />
        <h5>{modeConfig.heading}</h5>
        <p className="text-muted mb-4">
          Export {modeConfig.summaryKind} attendance report for <strong>{companyName}</strong>
        </p>

        {/* Info panel */}
        <div className="bg-body-tertiary rounded p-3 mb-3">
          <div className="row text-start fs-13 g-2">
            <div className="col-6"><strong>Company:</strong></div>
            <div className="col-6">{companyName}</div>
            <div className="col-6"><strong>Report Type:</strong></div>
            <div className="col-6">{modeConfig.reportTypeLabel}</div>
            <div className="col-6"><strong>{modeConfig.dateLabel}</strong></div>
            <div className="col-6">{formattedDate}</div>
            <div className="col-6"><strong>Location:</strong></div>
            <div className="col-6">{locationName}</div>
            <div className="col-6"><strong>Department:</strong></div>
            <div className="col-6">{departmentName}</div>
            {modeConfig.showStatus && (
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
                The exported report will include {modeConfig.summaryKind} attendance data based on your current filter settings.
              </small>
            </div>
          </div>
        </Alert>
      </div>
    </AppModal>
  )
}

export default CompanyExportModal

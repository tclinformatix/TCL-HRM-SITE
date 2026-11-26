'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

import { todayDhaka } from '@/utils/dhakaDate'
import { parseLocalDate } from '../config/form.config'
const CompanyReportSelectionModal = ({
  show,
  onHide,
  selectedCompany = '',
  companies = [],
  selectedDate = '',
  onSelectReportType,
}) => {
  const todayStr = todayDhaka()
  const [reportDate, setReportDate] = useState(selectedDate || todayStr)
  const prevCompanyRef = React.useRef(selectedCompany)
  const prevSelectedDateRef = React.useRef(selectedDate)

  useEffect(() => {
    // If the modal was completely closed and reopened for a different company or base date, reset
    if (prevCompanyRef.current !== selectedCompany || prevSelectedDateRef.current !== selectedDate) {
      setReportDate(selectedDate || todayStr)
      prevCompanyRef.current = selectedCompany
      prevSelectedDateRef.current = selectedDate
    }
  }, [selectedCompany, selectedDate, todayStr])

  const handleDateChange = (newVal) => {
    if (newVal && newVal > todayStr) {
      setReportDate(todayStr)
    } else {
      setReportDate(newVal)
    }
  }

  const companyName = companies.find((c) => c && c.id && c.id.toString() === selectedCompany?.toString())?.name || 'Selected Company'

  const validDateObj = parseLocalDate(reportDate) || new Date()

  const formattedDateLong = validDateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const formattedMonthYear = validDateObj.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const handleCardClick = (type) => {
    const activeDate = reportDate || selectedDate || todayStr
    onSelectReportType?.(type, activeDate)
  }

  return (
    <AppModal
      guideId="record-attendance.export"
      show={show}
      onHide={onHide}
      title="Select Company Report Type"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
    >
      <div className="d-flex align-items-center justify-content-between p-3 bg-body-tertiary rounded-3 mb-3 border border-opacity-10 flex-wrap gap-3">
        <div className="d-flex align-items-center gap-3">
          <div className="avatar-md bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center p-2 flex-shrink-0" style={{ width: '56px', height: '56px' }}>
            <IconifyIcon icon="solar:buildings-broken" className="fs-32" />
          </div>
          <div className="text-start">
            <h5 className="fw-bold mb-1 text-body">{companyName}</h5>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <span className="badge bg-soft-secondary text-secondary fw-semibold fs-11">Company ID: {selectedCompany}</span>
            </div>
          </div>
        </div>

        {/* Universal Date Picker */}
        <div style={{ minWidth: '180px', maxWidth: '220px' }}>
          <UniversalDatePicker
            name="company_report_target_date"
            label="Target Date"
            value={reportDate}
            onChange={(e) => handleDateChange(e.target.value)}
            max={todayStr}
            compact={true}
            size="sm"
          />
        </div>
      </div>

      <div className="text-center mb-3">
        <p className="text-muted small mb-0">Choose the type of attendance report you want to export for this company</p>
      </div>

      <div className="row g-3">
        {/* Daily Report Card */}
        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-secondary-subtle shadow-sm"
            onClick={() => handleCardClick('daily')}
            style={{ 
              cursor: 'pointer', 
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-secondary-subtle')
              e.currentTarget.classList.add('border-primary')
              e.currentTarget.style.transform = 'translateY(-4px)'
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(13, 110, 253, 0.12)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-primary')
              e.currentTarget.classList.add('border-secondary-subtle')
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <CardBody className="text-center p-3 d-flex flex-column align-items-center">
              <div className="avatar-md bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                <IconifyIcon icon="solar:calendar-broken" className="fs-24" />
              </div>
              <h6 className="mb-2 fw-bold text-body">Daily Report</h6>
              <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                Export details for {formattedDateLong}
              </p>
            </CardBody>
          </Card>
        </div>

        {/* Monthly Summarized Card */}
        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-secondary-subtle shadow-sm"
            onClick={() => handleCardClick('summarized')}
            style={{ 
              cursor: 'pointer', 
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-secondary-subtle')
              e.currentTarget.classList.add('border-success')
              e.currentTarget.style.transform = 'translateY(-4px)'
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(25, 135, 84, 0.12)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-success')
              e.currentTarget.classList.add('border-secondary-subtle')
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <CardBody className="text-center p-3 d-flex flex-column align-items-center">
              <div className="avatar-md bg-soft-success text-success rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                <IconifyIcon icon="solar:document-text-broken" className="fs-24" />
              </div>
              <h6 className="mb-2 fw-bold text-body">Monthly - Summarized</h6>
              <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                Export monthly summarized report for {formattedMonthYear}
              </p>
            </CardBody>
          </Card>
        </div>

        {/* Monthly Calendar Card */}
        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-secondary-subtle shadow-sm"
            onClick={() => handleCardClick('calendar')}
            style={{ 
              cursor: 'pointer', 
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-secondary-subtle')
              e.currentTarget.classList.add('border-warning')
              e.currentTarget.style.transform = 'translateY(-4px)'
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 193, 7, 0.12)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-warning')
              e.currentTarget.classList.add('border-secondary-subtle')
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <CardBody className="text-center p-3 d-flex flex-column align-items-center">
              <div className="avatar-md bg-soft-warning text-warning rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                <IconifyIcon icon="solar:calendar-linear" className="fs-24" />
              </div>
              <h6 className="mb-2 fw-bold text-body">Monthly - Calendar</h6>
              <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                Export monthly calendar grid report for {formattedMonthYear}
              </p>
            </CardBody>
          </Card>
        </div>

        {/* Custom Range Card */}
        <div className="col-md-3">
          <Card
            className="h-100 cursor-pointer border-2 hover-card border-secondary-subtle shadow-sm"
            onClick={() => handleCardClick('custom')}
            style={{ 
              cursor: 'pointer', 
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.classList.remove('border-secondary-subtle')
              e.currentTarget.classList.add('border-info')
              e.currentTarget.style.transform = 'translateY(-4px)'
              e.currentTarget.style.boxShadow = '0 8px 24px rgba(13, 202, 240, 0.12)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.classList.remove('border-info')
              e.currentTarget.classList.add('border-secondary-subtle')
              e.currentTarget.style.transform = 'none'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <CardBody className="text-center p-3 d-flex flex-column align-items-center">
              <div className="avatar-md bg-soft-info text-info rounded-circle d-flex align-items-center justify-content-center mb-3" style={{ width: '50px', height: '50px' }}>
                <IconifyIcon icon="solar:history-broken" className="fs-24" />
              </div>
              <h6 className="mb-2 fw-bold text-body">Custom Range</h6>
              <p className="text-muted small mb-0 flex-grow-1 text-center" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                Export custom range with PDF/Excel options
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </AppModal>
  )
}

export default CompanyReportSelectionModal

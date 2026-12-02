'use client'

import React, { useState, useEffect } from 'react'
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
  const [activeOption, setActiveOption] = useState(null)
  const prevCompanyRef = React.useRef(selectedCompany)
  const prevSelectedDateRef = React.useRef(selectedDate)

  useEffect(() => {
    if (!show) {
      setActiveOption(null)
    }
  }, [show])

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

  const reportOptions = [
    {
      type: 'daily',
      title: 'Daily Report',
      description: `Export details for ${formattedDateLong}`,
      icon: 'solar:calendar-broken',
      accent: 'primary',
      shadow: '0 8px 24px rgba(13, 110, 253, 0.12)',
    },
    {
      type: 'summarized',
      title: 'Monthly - Summarized',
      description: `Export monthly summarized report for ${formattedMonthYear}`,
      icon: 'solar:document-text-broken',
      accent: 'success',
      shadow: '0 8px 24px rgba(25, 135, 84, 0.12)',
    },
    {
      type: 'calendar',
      title: 'Monthly - Calendar',
      description: `Export monthly calendar grid report for ${formattedMonthYear}`,
      icon: 'solar:calendar-linear',
      accent: 'warning',
      shadow: '0 8px 24px rgba(255, 193, 7, 0.12)',
    },
    {
      type: 'custom',
      title: 'Custom Range',
      description: 'Export custom range with PDF/Excel options',
      icon: 'solar:history-broken',
      accent: 'info',
      shadow: '0 8px 24px rgba(13, 202, 240, 0.12)',
    },
  ]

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
        <div className="d-flex align-items-center gap-3 min-w-0 flex-grow-1">
          <div className="avatar-md bg-soft-primary text-primary rounded-circle d-flex align-items-center justify-content-center p-2 flex-shrink-0" style={{ width: '56px', height: '56px' }}>
            <IconifyIcon icon="solar:buildings-broken" className="fs-32" />
          </div>
          <div className="text-start min-w-0">
            <h5 className="fw-bold mb-1 text-body text-break">{companyName}</h5>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <span className="badge bg-soft-secondary text-secondary fw-semibold fs-11">Company ID: {selectedCompany}</span>
            </div>
          </div>
        </div>

        {/* Universal Date Picker */}
        <div className="w-100 w-sm-auto" style={{ minWidth: '180px' }}>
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
        {reportOptions.map((option) => {
          const isActive = activeOption === option.type
          return (
            <div className="col-12 col-sm-6 col-lg-3" key={option.type}>
              <button
                type="button"
                className={`card w-100 h-100 p-0 text-center border-2 hover-card shadow-sm focus-ring focus-ring-${option.accent} ${
                  isActive ? `border-${option.accent}` : 'border-secondary-subtle'
                }`}
                onClick={() => handleCardClick(option.type)}
                onMouseEnter={() => setActiveOption(option.type)}
                onMouseLeave={() => setActiveOption((prev) => (prev === option.type ? null : prev))}
                onFocus={() => setActiveOption(option.type)}
                onBlur={() => setActiveOption((prev) => (prev === option.type ? null : prev))}
                style={{
                  cursor: 'pointer',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: isActive ? 'translateY(-4px)' : 'none',
                  boxShadow: isActive ? option.shadow : undefined,
                }}
              >
                <span className="card-body w-100 text-center p-3 d-flex flex-column align-items-center">
                  <span
                    className={`avatar-md bg-soft-${option.accent} text-${option.accent} rounded-circle d-flex align-items-center justify-content-center mb-3`}
                    style={{ width: '50px', height: '50px' }}
                  >
                    <IconifyIcon icon={option.icon} className="fs-24" />
                  </span>
                  <span className="h6 mb-2 fw-bold text-body d-block">{option.title}</span>
                  <span className="text-muted small mb-0 flex-grow-1 text-center d-block" style={{ fontSize: '11px', lineHeight: '1.4' }}>
                    {option.description}
                  </span>
                </span>
              </button>
            </div>
          )
        })}
      </div>
    </AppModal>
  )
}

export default CompanyReportSelectionModal

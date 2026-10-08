'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Form, Badge, Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const LockModal = ({
  show,
  onHide,
  onSubmit,
  lockAction = 'lock', // 'lock' or 'unlock'
  companies = [],
  selectedCompany = '',
  preselectedStartDate = '',
  preselectedEndDate = '',
  submitting = false,
}) => {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    if (show) {
      setStartDate(preselectedStartDate || '')
      setEndDate(preselectedEndDate || '')
    }
  }, [show, preselectedStartDate, preselectedEndDate])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!startDate || !endDate) return
    onSubmit({
      startDate,
      endDate,
      action: lockAction,
    })
  }

  const companyName = companies.find((c) => c?.id?.toString() === selectedCompany?.toString())?.name || 'Unknown Company'

  return (
    <AppModal
      guideId="record-attendance.lock"
      show={show}
      onHide={onHide}
      title={`${lockAction === 'lock' ? 'Lock' : 'Unlock'} Attendance Records`}
      onSubmit={handleSubmit}
      submitLabel={lockAction === 'lock' ? 'Lock Records' : 'Unlock Records'}
      submitVariant={lockAction === 'lock' ? 'danger' : 'warning'}
      submitDisabled={!startDate || !endDate || submitting}
      submitting={submitting}
      submitIcon={
        <IconifyIcon
          icon={lockAction === 'lock' ? 'solar:lock-broken' : 'solar:lock-unlocked-broken'}
          className="me-1"
        />
      }
      scrollable={false}
    >
      <div className="text-center mb-4">
        <IconifyIcon
          icon={lockAction === 'lock' ? 'solar:shield-check-broken' : 'solar:shield-warning-broken'}
          className={`fs-48 mb-3 ${lockAction === 'lock' ? 'text-danger' : 'text-warning'}`}
        />
        <h5>{lockAction === 'lock' ? 'Lock' : 'Unlock'} Attendance for Period</h5>
        <p className="text-muted mb-3">
          {lockAction === 'lock'
            ? 'This will prevent any modifications to attendance records for the selected period.'
            : 'This will allow modifications to attendance records for the selected period.'}
        </p>
      </div>

      <div className="bg-light rounded p-3 mb-3">
        <div className="row text-start">
          <div className="col-12 mb-2">
            <strong>Company:</strong> {companyName}
          </div>

          {/* Start Date */}
          <div className="col-12 mt-2" {...guideAnchor('record-attendance.lock.field.start_date')}>
            <Form.Group>
              <Form.Label>
                Start Date <span className="text-danger">*</span>
              </Form.Label>
              <UniversalDatePicker
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                max={endDate || todayDhaka()}
                required
              />
            </Form.Group>
          </div>

          {/* End Date */}
          <div className="col-12 mt-2" {...guideAnchor('record-attendance.lock.field.end_date')}>
            <Form.Group>
              <Form.Label>
                End Date <span className="text-danger">*</span>
              </Form.Label>
              <UniversalDatePicker
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                max={todayDhaka()}
                required
              />
            </Form.Group>
          </div>

          <div className="col-6 mt-3">
            <strong className="me-2">Action:</strong>
            <Badge bg={lockAction === 'lock' ? 'danger' : 'warning'}>
              {lockAction === 'lock' ? 'LOCK' : 'UNLOCK'}
            </Badge>
          </div>
        </div>
      </div>

      <Alert variant={lockAction === 'lock' ? 'danger' : 'warning'} className="mb-0">
        <small>
          <strong>Warning:</strong>{' '}
          {lockAction === 'lock'
            ? 'Once locked, attendance records cannot be modified until unlocked. Only users with proper permissions can unlock the records.'
            : 'Unlocking will allow modifications to attendance records. Please ensure you want to proceed.'}
        </small>
      </Alert>
    </AppModal>
  )
}

export default LockModal

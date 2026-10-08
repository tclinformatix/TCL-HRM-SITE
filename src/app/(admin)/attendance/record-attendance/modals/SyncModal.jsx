'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect, useMemo } from 'react'
import { Form, Alert, Row, Col } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { attendanceRecordApi } from '../utils/attendanceRecordApi'

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const SyncModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  selectedCompany = '',
  submitting = false,
}) => {
  const [syncStartDate, setSyncStartDate] = useState('')
  const [syncEndDate, setSyncEndDate] = useState('')
  const [selectedSyncLocation, setSelectedSyncLocation] = useState('')

  // 1. Dependency configuration for useDependencyDropdowns
  const dropdownConfig = useMemo(() => ({
    company: {
      value: selectedCompany,
      queryParamKey: 'company_id',
    },
    location: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      responseKey: 'locations',
      searchParam: 'location_search',
      pageParam: 'locations_page',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'name',
    }
  }), [selectedCompany])

  // 2. Fetch locations based on company dependency
  const { fields } = useDependencyDropdowns(
    attendanceRecordApi.getUtils,
    dropdownConfig,
    { syncUrl: false }
  )

  const locationField = fields?.find((f) => f.queryParamKey === 'location_id') || {}
  const syncLocations = locationField.options || []
  const loadingSyncLocations = locationField.loading || false

  useEffect(() => {
    if (show) {
      setSyncStartDate('')
      setSyncEndDate('')
      setSelectedSyncLocation('')
    }
  }, [show])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!syncStartDate || !syncEndDate) return
    onSubmit({
      startDate: syncStartDate,
      endDate: syncEndDate,
      locationId: selectedSyncLocation || null,
    })
  }

  const companyName = companies.find((c) => c?.id?.toString() === selectedCompany?.toString())?.name || 'Unknown Company'

  return (
    <AppModal
      guideId="record-attendance.sync"
      show={show}
      onHide={onHide}
      title="Sync from BioTime"
      onSubmit={handleSubmit}
      submitLabel="Start Sync"
      submitDisabled={!syncStartDate || !syncEndDate || submitting}
      submitting={submitting}
      submitIcon={<IconifyIcon icon="solar:download-broken" className="me-1" />}
      scrollable={false}
    >
      <div className="text-center mb-4">
        <IconifyIcon icon="solar:server-broken" className="fs-48 text-primary mb-2" />
        <h5 className="fw-bold">Sync Attendance Data</h5>
        <p className="text-muted small">Fetch and process raw attendance logs from BioTime integration</p>
      </div>

      <div className="d-flex align-items-center justify-content-between p-3 bg-light rounded-3 mb-4 border border-opacity-10">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:library-broken" className="fs-20 text-primary" />
          <span className="fw-semibold text-dark fs-13">Target Company</span>
        </div>
        <span className="badge bg-soft-primary text-primary px-3 py-2 rounded fw-bold fs-12">{companyName}</span>
      </div>

      <Row>
        <Col md={6} {...guideAnchor('record-attendance.sync.field.start_date')}>
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold small text-muted">
              Start Date <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={syncStartDate}
              onChange={(e) => setSyncStartDate(e.target.value)}
              max={syncEndDate || todayDhaka()}
              style={{ height: '38px' }}
              required
            />
          </Form.Group>
        </Col>
        <Col md={6} {...guideAnchor('record-attendance.sync.field.end_date')}>
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold small text-muted">
              End Date <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={syncEndDate}
              onChange={(e) => setSyncEndDate(e.target.value)}
              min={syncStartDate}
              max={todayDhaka()}
              style={{ height: '38px' }}
              required
            />
          </Form.Group>
        </Col>
      </Row>

      {/* Location Selection */}
      <Form.Group className="mb-4" {...guideAnchor('record-attendance.sync.field.location')}>
        <UniversalSearchableDropdown
          label={
            <span className="fw-semibold small text-muted">
              Location <small className="text-muted">(Optional)</small>
            </span>
          }
          options={syncLocations}
          value={selectedSyncLocation}
          onChange={(e) => setSelectedSyncLocation(e.target.value)}
          placeholder="All Locations"
          valueKey="id"
          labelKey="name"
          showIcon={false}
          compact
          disabled={loadingSyncLocations}
        />
        <Form.Text className="text-muted mt-1 d-block small">
          Select a specific location to sync only its employees, or leave blank to sync all.
        </Form.Text>
      </Form.Group>

      <Alert variant="light" className="border border-info border-opacity-25 bg-soft-info bg-opacity-10 mb-0 d-flex gap-2">
        <IconifyIcon icon="solar:info-square-broken" className="text-info fs-20 flex-shrink-0 mt-0.5" />
        <div className="small text-dark-emphasis" style={{ lineHeight: '1.4' }}>
          <strong>Sync Details:</strong> This process will fetch raw attendance logs from BioTime. 
          {selectedSyncLocation ? ' Only employees belonging to the selected location will be synced.' : ' All company employees will be updated.'}
        </div>
      </Alert>
    </AppModal>
  )
}

export default SyncModal

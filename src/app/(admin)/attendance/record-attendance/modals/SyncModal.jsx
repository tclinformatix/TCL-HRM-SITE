'use client'

import React, { useState, useEffect } from 'react'
import { Form, Alert } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const SyncModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  selectedCompany = '',
  syncLocations = [],
  loadingSyncLocations = false,
  submitting = false,
}) => {
  const [syncStartDate, setSyncStartDate] = useState('')
  const [syncEndDate, setSyncEndDate] = useState('')
  const [selectedSyncLocation, setSelectedSyncLocation] = useState('')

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
      show={show}
      onHide={onHide}
      title="Sync from BioTime"
      onSubmit={handleSubmit}
      submitLabel="Start Sync"
      submitDisabled={!syncStartDate || !syncEndDate || submitting}
      submitting={submitting}
      submitIcon={<IconifyIcon icon="solar:download-broken" className="me-1" />}
    >
      <div className="text-center mb-4">
        <IconifyIcon icon="solar:server-broken" className="fs-48 text-primary mb-3" />
        <h5>Sync Attendance Data</h5>
        <p className="text-muted mb-3">This will fetch and process attendance data from BioTime for:</p>
      </div>

      <div className="mb-3">
        <div className="row text-start">
          <div className="col-6">
            <strong>Company:</strong>
          </div>
          <div className="col-6">{companyName}</div>
        </div>
      </div>

      {/* Start Date */}
      <Form.Group className="mt-3">
        <Form.Label>
          Start Date <span className="text-danger">*</span>
        </Form.Label>
        <Form.Control
          type="date"
          value={syncStartDate}
          onChange={(e) => setSyncStartDate(e.target.value)}
          max={syncEndDate || new Date().toISOString().split('T')[0]}
          required
        />
      </Form.Group>

      {/* End Date */}
      <Form.Group className="mt-3">
        <Form.Label>
          End Date <span className="text-danger">*</span>
        </Form.Label>
        <Form.Control
          type="date"
          value={syncEndDate}
          onChange={(e) => setSyncEndDate(e.target.value)}
          min={syncStartDate}
          max={new Date().toISOString().split('T')[0]}
          required
        />
      </Form.Group>

      {/* Location Selection */}
      <Form.Group className="mt-3 mb-3">
        <UniversalSearchableDropdown
          label={
            <span>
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
        <Form.Text className="text-muted mt-1 d-block">
          Select a specific location to sync only its employees, or leave blank to sync all locations.
        </Form.Text>
      </Form.Group>

      <Alert variant="info" className="mb-0">
        <small>
          <strong>Note:</strong> This process may take a few moments depending on the amount of data.
          {selectedSyncLocation
            ? ' Only employees from the selected location will be synced.'
            : ' All employees from the company will be synced.'}
          Existing records will be updated with new information from BioTime.
        </small>
      </Alert>
    </AppModal>
  )
}

export default SyncModal

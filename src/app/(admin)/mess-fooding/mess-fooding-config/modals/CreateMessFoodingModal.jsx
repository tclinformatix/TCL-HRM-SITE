'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { messFoodingApi } from '../utils/messFoodingApi'

const INITIAL_FORM = {
  company: '',
  location: '',
}

const CreateMessFoodingModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [locations, setLocations] = useState([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [validated, setValidated] = useState(false)

  useEffect(() => {
    if (show) {
      setFormData({
        company: preselectedCompany ? String(preselectedCompany) : '',
        location: '',
      })
      setValidated(false)
    }
  }, [show, preselectedCompany])

  useEffect(() => {
    let active = true
    const loadLocations = async () => {
      if (!show || !formData.company) {
        setLocations([])
        return
      }
      setLocationsLoading(true)
      try {
        const data = await messFoodingApi.getUtils({
          location: 'true',
          company_id: formData.company,
        })
        const list = Array.isArray(data?.locations)
          ? data.locations
          : data?.locations?.results || []
        if (active) setLocations(list)
      } catch {
        if (active) setLocations([])
      } finally {
        if (active) setLocationsLoading(false)
      }
    }

    loadLocations()
    return () => {
      active = false
    }
  }, [show, formData.company])

  const handleChange = (key, value) => {
    setFormData((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'company') next.location = ''
      return next
    })
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    setValidated(true)

    const companyId = formData.company || preselectedCompany
    const locationId = formData.location

    if (!companyId || !locationId) return

    onSubmit({
      company: Number(companyId),
      location: Number(locationId),
    })
  }

  const locationOptions = locations.map((l) => ({
    value: String(l.id),
    label: l.location_code ? `${l.location_code} - ${l.name}` : l.name,
  }))

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <div
            className="d-flex align-items-center justify-content-center rounded-3 bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 flex-shrink-0"
            style={{ width: '38px', height: '38px' }}
          >
            <IconifyIcon icon="solar:tuning-square-2-bold-duotone" className="fs-20" />
          </div>
          <div>
            <h6 className="mb-0 fw-bold fs-15">Create Mess Fooding Config</h6>
            <div className="fs-12 text-muted fw-normal">
              Assign location to mess fooding configuration
            </div>
          </div>
        </div>
      }
      size="md"
      centered
      cancelLabel="Cancel"
      cancelVariant="outline-secondary"
      onSubmit={handleSubmit}
      submitLabel="Create Record"
      submitting={submitting}
      submitDisabled={!formData.company || !formData.location}
      submitIcon="solar:add-circle-broken"
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3">
          <Col md={12}>
            <CompanyFilter
              label="Company"
              options={companies}
              value={formData.company}
              onChange={(e) => handleChange('company', e.target.value)}
              valueKey="id"
              labelKey="name"
              placeholder="Select Company"
              disabled={Boolean(preselectedCompany)}
              required
            />
          </Col>

          <Col md={12}>
            <UniversalSearchableDropdown
              label="Location"
              required
              options={locationOptions}
              value={formData.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder={locationsLoading ? 'Loading locations...' : 'Select Location'}
              disabled={!formData.company || locationsLoading}
              showIcon={false}
            />
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default React.memo(CreateMessFoodingModal)

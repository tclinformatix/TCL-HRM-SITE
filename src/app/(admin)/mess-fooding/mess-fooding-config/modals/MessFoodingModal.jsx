'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { messFoodingApi } from '../utils/messFoodingApi'

const INITIAL_FORM = {
  company: '',
  location: '',
}

const MessFoodingModal = ({
  show,
  onHide,
  onSave,
  submitting,
  error,
  companyOptions = [],
  initialData = null,
  mode = 'create',
  defaultCompany = '',
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [formError, setFormError] = useTimedState('')
  const [locations, setLocations] = useState([])
  const [locationsLoading, setLocationsLoading] = useState(false)

  useEffect(() => {
    if (show) {
      if (initialData) {
        setFormData({
          company: initialData.company_information?.id || initialData.company || '',
          location: initialData.location_information?.id || initialData.location || '',
        })
      } else {
        setFormData({
          ...INITIAL_FORM,
          company: defaultCompany || '',
        })
      }
      setFormError('')
    }
  }, [show, initialData, defaultCompany, setFormError])

  useEffect(() => {
    let active = true
    const loadLocations = async () => {
      if (!show || !formData.company) {
        setLocations([])
        return
      }
      setLocationsLoading(true)
      try {
        const data = await messFoodingApi.getUtils(formData.company)
        if (active) setLocations(data.locations || [])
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
    e.preventDefault()
    setFormError('')

    if (!formData.company) return setFormError('Company is required.')
    if (!formData.location) return setFormError('Location is required.')

    onSave(formData)
  }

  return (
    <Modal show={show} onHide={onHide} backdrop="static" centered>
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fs-16 fw-bold">{mode === 'edit' ? 'Edit Mess Fooding Config' : 'Add Mess Fooding Config'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit} autoComplete="off">
        <Modal.Body className="p-4">
          {error && <div className="alert alert-danger py-2 fs-13">{error}</div>}
          {formError && <div className="alert alert-warning py-2 fs-13">{formError}</div>}

          <Row className="g-3">
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Company"
                required
                options={companyOptions.map((c) => ({ value: c.id, label: c.name }))}
                value={formData.company}
                onChange={(e) => handleChange('company', e.target.value)}
                placeholder="Select Company..."
                disabled={mode === 'edit' || Boolean(defaultCompany)}
              />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Location"
                required
                options={locations.map((l) => ({ value: l.id, label: l.name }))}
                value={formData.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder={locationsLoading ? 'Loading locations...' : 'Select Location...'}
                disabled={mode === 'edit' || !formData.company || locationsLoading}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light">
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting} className="min-w-100">
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Saving...
              </>
            ) : mode === 'edit' ? (
              'Update'
            ) : (
              'Save'
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default MessFoodingModal

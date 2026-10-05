'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { messFoodingApi } from '../utils/messFoodingApi'

const EditMessFoodingModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState({ company: '', location: '' })
  const [companyName, setCompanyName] = useState('')
  const [locations, setLocations] = useState([])
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [validated, setValidated] = useState(false)

  const recordId = record?.pk || record?.id

  useEffect(() => {
    if (!show || !record) return

    let active = true
    setValidated(false)
    setLoadingDetail(true)

    const loadData = async () => {
      try {
        let compId = record.company_information?.id || record.company || preselectedCompany || ''
        let locId = record.location_information?.id || record.location || ''
        let compName = record.company_information?.name || record.company_name || ''

        // If company or location ID is not directly in the list item, fetch full details
        if (!compId || !locId) {
          try {
            const detail = await messFoodingApi.getDetail(recordId)
            if (active && detail) {
              compId = detail.company_information?.id || detail.company || compId
              locId = detail.location_information?.id || detail.location || locId
              compName = detail.company_information?.name || compName
            }
          } catch (err) {
            console.warn('[EditMessFoodingModal] Could not fetch detail:', err)
          }
        }

        if (!active) return

        setCompanyName(compName)
        setFormData({
          company: compId ? String(compId) : '',
          location: locId ? String(locId) : '',
        })

        // Load locations for the active company
        if (compId) {
          try {
            const data = await messFoodingApi.getUtils({
              location: 'true',
              company_id: compId,
            })
            const list = Array.isArray(data?.locations)
              ? data.locations
              : data?.locations?.results || []
            if (active) setLocations(list)
          } catch (err) {
            console.warn('[EditMessFoodingModal] Failed to load locations:', err)
            if (active) setLocations([])
          }
        }
      } finally {
        if (active) setLoadingDetail(false)
      }
    }

    loadData()

    return () => {
      active = false
    }
  }, [show, record, recordId, preselectedCompany])

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    setValidated(true)

    const companyId = formData.company
    const locationId = formData.location

    if (!companyId || !locationId || !recordId) return

    onSubmit(recordId, {
      company: Number(companyId),
      location: Number(locationId),
    })
  }

  // Ensure the company is present in options list so CompanyFilter can display the label
  const resolvedCompanyOptions = React.useMemo(() => {
    const list = [...companies]
    if (formData.company && !list.some((c) => String(c.id) === String(formData.company))) {
      list.push({
        id: formData.company,
        name: companyName || (formData.company ? `Company ${formData.company}` : ''),
      })
    }
    return list
  }, [companies, formData.company, companyName])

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
            <IconifyIcon icon="solar:pen-2-bold-duotone" className="fs-20" />
          </div>
          <div>
            <h6 className="mb-0 fw-bold fs-15">Edit Mess Fooding Config</h6>
            <div className="fs-12 text-muted fw-normal">
              Update location assignment
            </div>
          </div>
        </div>
      }
      size="md"
      centered
      loading={loadingDetail}
      loadingMessage="Loading configuration..."
      cancelLabel="Cancel"
      cancelVariant="outline-secondary"
      onSubmit={handleSubmit}
      submitLabel="Save Changes"
      submitting={submitting}
      submitDisabled={!formData.company || !formData.location || loadingDetail}
      submitIcon="solar:diskette-broken"
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3 py-1">
          <Col md={12}>
            <CompanyFilter
              label="Company"
              options={resolvedCompanyOptions}
              value={formData.company}
              valueKey="id"
              labelKey="name"
              disabled={true}
              required
            />
          </Col>

          <Col md={12}>
            <UniversalSearchableDropdown
              label="Location"
              required
              options={locationOptions}
              value={formData.location}
              onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
              placeholder={loadingDetail ? 'Loading locations...' : 'Select Location'}
              disabled={loadingDetail}
              showIcon={false}
            />
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default React.memo(EditMessFoodingModal)

'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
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
  const [validated, setValidated] = useState(false)

  // Dependency dropdown configuration for paginated & searchable location
  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: formData.company,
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
        labelKey: (item) => (item.location_code ? `${item.location_code} - ${item.name}` : item.name),
      },
    }),
    [formData.company],
  )

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
  } = useDependencyDropdowns(messFoodingApi.getUtils, dropdownConfig, {
    syncUrl: false,
    defaultPageSize: 20,
  })

  const locationField = fields.find((f) => f.queryParamKey === 'location_id')

  useEffect(() => {
    if (show) {
      setFormData({
        company: preselectedCompany ? String(preselectedCompany) : '',
        location: '',
      })
      setValidated(false)
      handleClearFilters()
    }
  }, [show, preselectedCompany, handleClearFilters])

  const handleCompanyChange = (newCompany) => {
    setFormData({ company: newCompany, location: '' })
    handleFilterChange('location_id', '')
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
              onChange={(e) => handleCompanyChange(e.target.value)}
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
              options={locationField?.options || []}
              fetchOptions={locationField?.fetchOptions}
              value={formData.location}
              onChange={(e, payload) => {
                const val = e.target.value
                setFormData((prev) => ({ ...prev, location: val }))
                handleFilterChange('location_id', val, payload)
              }}
              placeholder={locationField?.placeholder || (!formData.company ? 'Select company first' : 'Select Location')}
              disabled={!formData.company || locationField?.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={locationField?.hasMore}
              nextUrl={locationField?.nextUrl}
              showIcon={false}
            />
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default React.memo(CreateMessFoodingModal)

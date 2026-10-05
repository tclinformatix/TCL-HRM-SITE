'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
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
  const [initialLocationOption, setInitialLocationOption] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [validated, setValidated] = useState(false)

  const recordId = record?.pk || record?.id

  // 1. Dependency dropdown configuration for paginated & searchable location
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
    if (!show || !record) return

    let active = true
    setValidated(false)
    setLoadingDetail(true)

    const loadData = async () => {
      try {
        let compId = record.company_information?.id || record.company || preselectedCompany || ''
        let locId = record.location_information?.id || record.location || ''
        let compName = record.company_information?.name || record.company_name || ''
        let initialLocOpt = null

        if (record.location_information) {
          initialLocOpt = {
            value: String(record.location_information.id),
            label: record.location_information.location_code
              ? `${record.location_information.location_code} - ${record.location_information.name}`
              : record.location_information.name,
          }
        } else if (record.location_name) {
          initialLocOpt = {
            value: String(record.location),
            label: record.location_name,
          }
        }

        // If company or location ID is not directly in the list item, fetch full details
        if (!compId || !locId) {
          try {
            const detail = await messFoodingApi.getDetail(recordId)
            if (active && detail) {
              compId = detail.company_information?.id || detail.company || compId
              locId = detail.location_information?.id || detail.location || locId
              compName = detail.company_information?.name || compName
              if (detail.location_information) {
                initialLocOpt = {
                  value: String(detail.location_information.id),
                  label: detail.location_information.location_code
                    ? `${detail.location_information.location_code} - ${detail.location_information.name}`
                    : detail.location_information.name,
                }
              }
            }
          } catch (err) {
            console.warn('[EditMessFoodingModal] Could not fetch detail:', err)
          }
        }

        if (!active) return

        setCompanyName(compName)
        setInitialLocationOption(initialLocOpt)
        setFormData({
          company: compId ? String(compId) : '',
          location: locId ? String(locId) : '',
        })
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
  const resolvedCompanyOptions = useMemo(() => {
    const list = [...companies]
    if (formData.company && !list.some((c) => String(c.id) === String(formData.company))) {
      list.push({
        id: formData.company,
        name: companyName || (formData.company ? `Company ${formData.company}` : ''),
      })
    }
    return list
  }, [companies, formData.company, companyName])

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
              options={locationField?.options || []}
              fetchOptions={locationField?.fetchOptions}
              initialOption={initialLocationOption}
              initialLabel={initialLocationOption?.label}
              value={formData.location}
              onChange={(e, payload) => {
                const val = e.target.value
                setFormData((prev) => ({ ...prev, location: val }))
                handleFilterChange('location_id', val, payload)
              }}
              placeholder={locationField?.placeholder || (loadingDetail ? 'Loading locations...' : 'Select Location')}
              disabled={loadingDetail || locationField?.disabled}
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

export default React.memo(EditMessFoodingModal)

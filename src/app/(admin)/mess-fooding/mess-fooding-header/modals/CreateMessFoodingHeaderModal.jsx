'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'

const INITIAL_FORM = {
  company: '',
  mess_fooding: '',
  pay_period: '',
}

const CreateMessFoodingHeaderModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [validated, setValidated] = useState(false)

  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: formData.company,
        queryParamKey: 'company_id',
      },
      mess_fooding: {
        dependsOn: 'company',
        apiKey: 'mess_fooding',
        queryParamKey: 'mess_fooding_id',
        responseKey: 'mess_fooding',
        searchParam: 'mess_fooding_search',
        pageParam: 'mess_fooding_page',
        label: 'Mess Fooding Setup',
        valueKey: 'id',
        labelKey: (item) => item.location__name || item.location_name || item.name || `Setup #${item.id || item.pk}`,
      },
      pay_period: {
        dependsOn: 'company',
        apiKey: 'pay_period',
        queryParamKey: 'pay_period_id',
        responseKey: 'payperiods',
        searchParam: 'pay_period_search',
        pageParam: 'payperiods_page',
        label: 'Pay Period',
        valueKey: 'id',
        labelKey: (item) => item.period_name,
      },
    }),
    [formData.company],
  )

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
  } = useDependencyDropdowns(messFoodingHeaderApi.getUtils, dropdownConfig, {
    syncUrl: false,
    defaultPageSize: 20,
  })

  const setupField = fields.find((f) => f.queryParamKey === 'mess_fooding_id')
  const periodField = fields.find((f) => f.queryParamKey === 'pay_period_id')

  useEffect(() => {
    if (show) {
      setFormData({
        company: preselectedCompany ? String(preselectedCompany) : '',
        mess_fooding: '',
        pay_period: '',
      })
      setValidated(false)
      handleClearFilters()
    }
  }, [show, preselectedCompany, handleClearFilters])

  const handleCompanyChange = (newCompany) => {
    setFormData({ company: newCompany, mess_fooding: '', pay_period: '' })
    handleFilterChange('mess_fooding_id', '')
    handleFilterChange('pay_period_id', '')
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    setValidated(true)

    const companyId = formData.company || preselectedCompany
    if (!companyId || !formData.mess_fooding || !formData.pay_period) return

    onSubmit({
      company: Number(companyId),
      mess_fooding: Number(formData.mess_fooding),
      pay_period: Number(formData.pay_period),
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
            <h6 className="mb-0 fw-bold fs-15">Create Mess Fooding Header</h6>
            <div className="fs-12 text-muted fw-normal">
              Initialize location fooding charges for a pay period
            </div>
          </div>
        </div>
      }
      size="md"
      centered
      cancelLabel="Cancel"
      cancelVariant="outline-secondary"
      onSubmit={handleSubmit}
      submitLabel="Create Header"
      submitting={submitting}
      submitDisabled={!formData.company || !formData.mess_fooding || !formData.pay_period}
      submitIcon="solar:add-circle-broken"
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3 py-1">
          {/* Company */}
          <Col md={12}>
            <CompanyFilter
              label="Company"
              options={companies}
              value={formData.company}
              onChange={(e) => handleCompanyChange(e.target.value)}
              disabled={Boolean(preselectedCompany)}
              required
            />
          </Col>

          {/* Mess Fooding Setup */}
          <Col md={12}>
            <UniversalSearchableDropdown
              label="Mess Fooding Setup"
              required
              options={setupField?.options || []}
              fetchOptions={setupField?.fetchOptions}
              value={formData.mess_fooding}
              onChange={(e, payload) => {
                const val = e.target.value
                setFormData((prev) => ({ ...prev, mess_fooding: val }))
                handleFilterChange('mess_fooding_id', val, payload)
              }}
              placeholder={setupField?.placeholder || (!formData.company ? 'Select company first' : 'Select Location Setup')}
              disabled={!formData.company || setupField?.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={setupField?.hasMore}
              nextUrl={setupField?.nextUrl}
              showIcon={false}
            />
          </Col>

          {/* Pay Period */}
          <Col md={12}>
            <UniversalSearchableDropdown
              label="Pay Period"
              required
              options={periodField?.options || []}
              fetchOptions={periodField?.fetchOptions}
              value={formData.pay_period}
              onChange={(e, payload) => {
                const val = e.target.value
                setFormData((prev) => ({ ...prev, pay_period: val }))
                handleFilterChange('pay_period_id', val, payload)
              }}
              placeholder={periodField?.placeholder || (!formData.company ? 'Select company first' : 'Select Pay Period')}
              disabled={!formData.company || periodField?.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={periodField?.hasMore}
              nextUrl={periodField?.nextUrl}
              showIcon={false}
            />
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default React.memo(CreateMessFoodingHeaderModal)

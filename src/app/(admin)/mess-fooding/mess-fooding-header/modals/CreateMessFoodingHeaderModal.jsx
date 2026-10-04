'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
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

  const [setups, setSetups] = useState([])
  const [setupsLoading, setSetupsLoading] = useState(false)

  const [periods, setPeriods] = useState([])
  const [periodsLoading, setPeriodsLoading] = useState(false)

  useEffect(() => {
    if (show) {
      setFormData({
        company: preselectedCompany ? String(preselectedCompany) : '',
        mess_fooding: '',
        pay_period: '',
      })
      setValidated(false)
    }
  }, [show, preselectedCompany])

  // Load dependent setups & pay periods for selected company
  useEffect(() => {
    let active = true
    const activeCompany = formData.company || preselectedCompany

    if (!show || !activeCompany) {
      setSetups([])
      setPeriods([])
      return
    }

    const loadLookups = async () => {
      setSetupsLoading(true)
      setPeriodsLoading(true)
      try {
        const [setupRes, periodRes] = await Promise.all([
          messFoodingHeaderApi.getUtils({
            mess_fooding: 'true',
            company_id: activeCompany,
          }),
          messFoodingHeaderApi.getUtils({
            pay_period: 'true',
            company_id: activeCompany,
          }),
        ])

        if (active) {
          const rawSetups = Array.isArray(setupRes?.mess_fooding)
            ? setupRes.mess_fooding
            : setupRes?.mess_fooding?.results || []
          setSetups(rawSetups)

          const rawPeriods = Array.isArray(periodRes?.payperiods)
            ? periodRes.payperiods
            : periodRes?.payperiods?.results || periodRes?.pay_periods?.results || periodRes?.pay_periods || []
          setPeriods(rawPeriods)
        }
      } catch (err) {
        console.error('[CreateMessFoodingHeaderModal] Error loading lookups:', err)
        if (active) {
          setSetups([])
          setPeriods([])
        }
      } finally {
        if (active) {
          setSetupsLoading(false)
          setPeriodsLoading(false)
        }
      }
    }

    loadLookups()
    return () => {
      active = false
    }
  }, [show, formData.company, preselectedCompany])

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'company') {
        next.mess_fooding = ''
        next.pay_period = ''
      }
      return next
    })
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    setValidated(true)

    if (!formData.mess_fooding || !formData.pay_period) return

    onSubmit({
      mess_fooding: Number(formData.mess_fooding),
      pay_period: Number(formData.pay_period),
    })
  }

  const setupOptions = setups.map((s) => ({
    value: String(s.id || s.pk),
    label: s.location__name || s.location_name || s.name || `Setup #${s.id || s.pk}`,
  }))

  const periodOptions = periods.map((p) => ({
    value: String(p.id),
    label: p.period_name || `Period #${p.id}`,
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
      submitDisabled={!formData.mess_fooding || !formData.pay_period || setupsLoading || periodsLoading}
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
              onChange={(e) => handleChange('company', e.target.value)}
              disabled={Boolean(preselectedCompany)}
              required
            />
          </Col>

          {/* Mess Fooding Setup */}
          <Col md={12}>
            <UniversalSearchableDropdown
              label="Mess Fooding Setup"
              required
              options={setupOptions}
              value={formData.mess_fooding}
              onChange={(e) => handleChange('mess_fooding', e.target.value)}
              placeholder={setupsLoading ? 'Loading setups...' : 'Select Location Setup'}
              disabled={!formData.company || setupsLoading}
              showIcon={false}
            />
          </Col>

          {/* Pay Period */}
          <Col md={12}>
            <UniversalSearchableDropdown
              label="Pay Period"
              required
              options={periodOptions}
              value={formData.pay_period}
              onChange={(e) => handleChange('pay_period', e.target.value)}
              placeholder={periodsLoading ? 'Loading periods...' : 'Select Pay Period'}
              disabled={!formData.company || periodsLoading}
              showIcon={false}
            />
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default React.memo(CreateMessFoodingHeaderModal)

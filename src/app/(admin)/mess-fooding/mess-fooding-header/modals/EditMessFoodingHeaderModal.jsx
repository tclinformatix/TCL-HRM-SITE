'use client'

import React, { useState, useEffect } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'

const EditMessFoodingHeaderModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    company: '',
    mess_fooding: '',
    pay_period: '',
  })
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [validated, setValidated] = useState(false)

  const [setups, setSetups] = useState([])
  const [setupsLoading, setSetupsLoading] = useState(false)

  const [periods, setPeriods] = useState([])
  const [periodsLoading, setPeriodsLoading] = useState(false)

  const recordPk = record?.pk || record?.id

  useEffect(() => {
    if (!show || !record) return

    let active = true
    setValidated(false)

    const initData = async () => {
      let targetCompany =
        record.pay_period_information?.company ||
        record.company_id ||
        record.company ||
        preselectedCompany ||
        ''
      let targetSetup =
        record.mess_fooding_information?.pk ||
        record.mess_fooding_information?.id ||
        record.mess_fooding_id ||
        record.mess_fooding ||
        ''
      let targetPeriod =
        record.pay_period_information?.id ||
        record.pay_period_id ||
        record.pay_period ||
        ''

      if ((!targetSetup || !targetPeriod) && recordPk) {
        setLoadingDetail(true)
        try {
          const detail = await messFoodingHeaderApi.getDetail(recordPk)
          if (active && detail) {
            targetCompany = detail.pay_period_information?.company || targetCompany
            targetSetup = detail.mess_fooding_information?.pk || detail.mess_fooding_information?.id || targetSetup
            targetPeriod = detail.pay_period_information?.id || targetPeriod
          }
        } catch (err) {
          console.error('[EditMessFoodingHeaderModal] Detail fetch error:', err)
        } finally {
          if (active) setLoadingDetail(false)
        }
      }

      if (active) {
        setFormData({
          company: targetCompany ? String(targetCompany) : '',
          mess_fooding: targetSetup ? String(targetSetup) : '',
          pay_period: targetPeriod ? String(targetPeriod) : '',
        })
      }
    }

    initData()
    return () => {
      active = false
    }
  }, [show, record, recordPk, preselectedCompany])

  // Load dependent options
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
        console.error('[EditMessFoodingHeaderModal] Lookup error:', err)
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
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    setValidated(true)

    if (!formData.mess_fooding || !formData.pay_period || !recordPk) return

    onSubmit(recordPk, {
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
            <IconifyIcon icon="solar:pen-2-bold-duotone" className="fs-20" />
          </div>
          <div>
            <h6 className="mb-0 fw-bold fs-15">Edit Mess Fooding Header</h6>
            <div className="fs-12 text-muted fw-normal">
              Update location or pay period assignment
            </div>
          </div>
        </div>
      }
      size="md"
      centered
      loading={loadingDetail}
      cancelLabel="Cancel"
      cancelVariant="outline-secondary"
      onSubmit={handleSubmit}
      submitLabel="Save Changes"
      submitting={submitting}
      submitDisabled={!formData.mess_fooding || !formData.pay_period || loadingDetail || setupsLoading || periodsLoading}
      submitIcon="solar:diskette-broken"
    >
      <Form noValidate validated={validated} onSubmit={handleSubmit}>
        <Row className="g-3 py-1">
          {/* Company */}
          <Col md={12}>
            <CompanyFilter
              label="Company"
              options={companies}
              value={formData.company}
              disabled={true}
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
              disabled={setupsLoading}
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
              disabled={periodsLoading}
              showIcon={false}
            />
          </Col>
        </Row>
      </Form>
    </AppModal>
  )
}

export default React.memo(EditMessFoodingHeaderModal)

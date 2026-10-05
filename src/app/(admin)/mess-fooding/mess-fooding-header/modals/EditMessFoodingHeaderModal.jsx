'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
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
  const [initialSetupOption, setInitialSetupOption] = useState(null)
  const [initialPeriodOption, setInitialPeriodOption] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [validated, setValidated] = useState(false)

  const recordPk = record?.pk || record?.id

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

      let initSetup = null
      let initPeriod = null

      if (record.mess_fooding_information) {
        initSetup = {
          value: String(targetSetup),
          label:
            record.mess_fooding_information.location_name ||
            record.mess_fooding_information.location__name ||
            record.mess_fooding_location ||
            record.mess_fooding_information.name ||
            (targetSetup ? `Setup #${targetSetup}` : ''),
        }
      } else if (record.mess_fooding_location) {
        initSetup = {
          value: String(targetSetup),
          label: record.mess_fooding_location,
        }
      }

      if (record.pay_period_information) {
        initPeriod = {
          value: String(targetPeriod),
          label: record.pay_period_information.period_name || record.pay_period_name || (targetPeriod ? `Period #${targetPeriod}` : ''),
        }
      } else if (record.pay_period_name) {
        initPeriod = {
          value: String(targetPeriod),
          label: record.pay_period_name,
        }
      }

      if ((!targetSetup || !targetPeriod) && recordPk) {
        setLoadingDetail(true)
        try {
          const detail = await messFoodingHeaderApi.getDetail(recordPk)
          if (active && detail) {
            targetCompany = detail.pay_period_information?.company || targetCompany
            targetSetup = detail.mess_fooding_information?.pk || detail.mess_fooding_information?.id || targetSetup
            targetPeriod = detail.pay_period_information?.id || targetPeriod

            if (detail.mess_fooding_information) {
              initSetup = {
                value: String(targetSetup),
                label:
                  detail.mess_fooding_information.location_name ||
                  detail.mess_fooding_information.location__name ||
                  detail.mess_fooding_location ||
                  detail.mess_fooding_information.name ||
                  (targetSetup ? `Setup #${targetSetup}` : ''),
              }
            }
            if (detail.pay_period_information) {
              initPeriod = {
                value: String(targetPeriod),
                label: detail.pay_period_information.period_name || detail.pay_period_name || `Period #${targetPeriod}`,
              }
            }
          }
        } catch (err) {
          console.error('[EditMessFoodingHeaderModal] Detail fetch error:', err)
        } finally {
          if (active) setLoadingDetail(false)
        }
      }

      if (active) {
        setInitialSetupOption(initSetup)
        setInitialPeriodOption(initPeriod)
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

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    setValidated(true)

    if (!formData.mess_fooding || !formData.pay_period || !recordPk) return

    onSubmit(recordPk, {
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
      submitDisabled={!formData.mess_fooding || !formData.pay_period || loadingDetail}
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
              options={setupField?.options || []}
              fetchOptions={setupField?.fetchOptions}
              initialOption={initialSetupOption}
              initialLabel={initialSetupOption?.label}
              value={formData.mess_fooding}
              onChange={(e, payload) => {
                const val = e.target.value
                setFormData((prev) => ({ ...prev, mess_fooding: val }))
                handleFilterChange('mess_fooding_id', val, payload)
              }}
              placeholder={setupField?.placeholder || (loadingDetail ? 'Loading setups...' : 'Select Location Setup')}
              disabled={loadingDetail || setupField?.disabled}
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
              initialOption={initialPeriodOption}
              initialLabel={initialPeriodOption?.label}
              value={formData.pay_period}
              onChange={(e, payload) => {
                const val = e.target.value
                setFormData((prev) => ({ ...prev, pay_period: val }))
                handleFilterChange('pay_period_id', val, payload)
              }}
              placeholder={periodField?.placeholder || (loadingDetail ? 'Loading periods...' : 'Select Pay Period')}
              disabled={loadingDetail || periodField?.disabled}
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

export default React.memo(EditMessFoodingHeaderModal)


import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { messFoodingDisbursementApi } from '../utils/messFoodingDisbursementApi'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'

const MessFoodingDisbursementModal = ({
  show,
  onHide,
  onSave,
  submitting,
  error,
  companyOptions = [],
  initialData = null,
  mode = 'create',
  defaultCompany = '',
  defaultPayPeriod = '',
  defaultHeader = '',
}) => {
  const [formData, setFormData] = useState({
    mess_fooding_header: '',
    date: '',
    amount: '',
  })
  const [company, setCompany] = useState('')
  const [payPeriodId, setPayPeriodId] = useState('')
  const [formError, setFormError] = useTimedState('')

  const [headerList, setHeaderList] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [loadingUtils, setLoadingUtils] = useState(false)
  const [selectedHeaderDetail, setSelectedHeaderDetail] = useState(null)
  const [selectedPayPeriodDetail, setSelectedPayPeriodDetail] = useState(null)

  useEffect(() => {
    if (show) {
      if (initialData) {
        setCompany(initialData.mess_fooding_header_information?.company_id || '')
        setPayPeriodId(initialData.mess_fooding_header_information?.pay_period_id || '')
        setFormData({
          mess_fooding_header: initialData.mess_fooding_header_information?.pk || '',
          date: initialData.date || '',
          amount: initialData.amount || '',
        })
      } else {
        setCompany(defaultCompany || '')
        setPayPeriodId(defaultPayPeriod || '')
        const today = new Date().toISOString().split('T')[0]
        setFormData({
          mess_fooding_header: defaultHeader || '',
          date: today,
          amount: '',
        })
        setSelectedHeaderDetail(null)
        setSelectedPayPeriodDetail(null)
      }
      setFormError('')
    }
  }, [show, initialData, defaultCompany, defaultPayPeriod, defaultHeader, setFormError])

  useEffect(() => {
    let active = true
    const loadUtils = async () => {
      if (!show || !company) {
        setHeaderList([])
        setPayPeriods([])
        return
      }
      setLoadingUtils(true)
      try {
        const params = { company_id: company }
        if (payPeriodId) params.pay_period_id = payPeriodId

        const data = await messFoodingDisbursementApi.getUtils(params)
        if (active) {
          setHeaderList(data.mess_fooding_header || [])
          // Always populate pay periods if we got them,
          // or at least when we have them in the response.
          if (data.pay_periods) {
            setPayPeriods(data.pay_periods)
          }
        }
      } catch (err) {
        if (active) {
          setHeaderList([])
          setPayPeriods([])
        }
      } finally {
        if (active) setLoadingUtils(false)
      }
    }
    loadUtils()
    return () => {
      active = false
    }
  }, [show, company, payPeriodId])

  // Monitor selection to show info/validate
  useEffect(() => {
    // 1. Find Header Detail
    const header = formData.mess_fooding_header ? headerList.find((h) => String(h.pk) === String(formData.mess_fooding_header)) : null
    setSelectedHeaderDetail(header)

    // 2. Find Pay Period Detail
    let period = null
    if (payPeriodId) {
      period = payPeriods.find((p) => String(p.id) === String(payPeriodId))
    } else if (header) {
      period = payPeriods.find((p) => p.period_name === header.pay_period_name)
    }
    setSelectedPayPeriodDetail(period)
  }, [formData.mess_fooding_header, payPeriodId, headerList, payPeriods])

  // Update date based on selected period in create mode
  useEffect(() => {
    if (mode === 'create' && selectedPayPeriodDetail?.start_date) {
      setFormData((prev) => ({ ...prev, date: selectedPayPeriodDetail.start_date }))
    }
  }, [selectedPayPeriodDetail, mode])

  const isPeriodOpen = selectedPayPeriodDetail?.status === 'OPEN'

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')

    if (!formData.mess_fooding_header) return setFormError('Mess Fooding Header is required.')
    if (!formData.date) return setFormError('Date is required.')
    if (formData.amount === '' || Number(formData.amount) < 0) return setFormError('Valid amount is required.')

    if (selectedPayPeriodDetail) {
      if (!isPeriodOpen && mode === 'create') {
        return setFormError(`Cannot create entry. Pay period status is ${selectedPayPeriodDetail.status || 'CLOSED'}.`)
      }

      if (formData.date < selectedPayPeriodDetail.start_date || formData.date > selectedPayPeriodDetail.end_date) {
        return setFormError(
          `Date must be between ${formatDate(selectedPayPeriodDetail.start_date)} and ${formatDate(selectedPayPeriodDetail.end_date)}.`,
        )
      }
    }

    onSave(formData)
  }

  return (
    <Modal show={show} onHide={onHide} backdrop="static" centered size="lg">
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fs-16 fw-bold">{mode === 'edit' ? 'Edit Disbursement Entry' : 'Add Disbursement Entry'}</Modal.Title>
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
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value)
                  setPayPeriodId('')
                  setFormData((prev) => ({ ...prev, mess_fooding_header: '' }))
                }}
                placeholder="Select Company..."
                disabled={mode === 'edit' || Boolean(defaultCompany)}
              />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Pay Period"
                required
                options={payPeriods.map((p) => ({ value: p.id, label: p.period_name }))}
                value={payPeriodId}
                onChange={(e) => {
                  setPayPeriodId(e.target.value)
                  setFormData((prev) => ({ ...prev, mess_fooding_header: '' }))
                }}
                placeholder="Select Pay Period..."
                disabled={!company || mode === 'edit'}
              />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Mess Fooding Header"
                required
                options={headerList.map((h) => ({
                  value: h.pk,
                  label: `${h.mess_fooding_location} - ${h.pay_period_name}`,
                }))}
                value={formData.mess_fooding_header}
                onChange={(e) => setFormData((prev) => ({ ...prev, mess_fooding_header: e.target.value }))}
                placeholder={loadingUtils ? 'Loading headers...' : 'Select Header...'}
                disabled={!company || loadingUtils || mode === 'edit'}
              />
            </Col>

            {selectedPayPeriodDetail && (
              <Col md={12}>
                <div className="p-3 rounded-3 bg-light border-0 shadow-none mb-2">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <div
                        className="bg-primary bg-opacity-10 text-primary p-2 rounded-circle d-flex align-items-center justify-content-center"
                        style={{ width: '32px', height: '32px' }}>
                        <IconifyIcon icon="solar:calendar-bold-duotone" />
                      </div>
                      <div>
                        <div className="fw-bold fs-13 text-dark">Pay Period: {selectedPayPeriodDetail.period_name}</div>
                        <div className="text-muted fs-11">
                          Valid Range: <span className="fw-medium text-dark">{formatDate(selectedPayPeriodDetail.start_date)}</span> to{' '}
                          <span className="fw-medium text-dark">{formatDate(selectedPayPeriodDetail.end_date)}</span>
                        </div>
                      </div>
                    </div>
                    <Badge
                      bg={isPeriodOpen ? 'soft-success' : 'soft-danger'}
                      className={`text-${isPeriodOpen ? 'success' : 'danger'} border border-${isPeriodOpen ? 'success' : 'danger'} border-opacity-10`}>
                      {selectedPayPeriodDetail.status}
                    </Badge>
                  </div>
                </div>
              </Col>
            )}

            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-13 fw-bold text-dark">Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                  min={selectedPayPeriodDetail?.start_date}
                  max={selectedPayPeriodDetail?.end_date}
                  disabled={!formData.mess_fooding_header || (!isPeriodOpen && mode === 'create')}
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-13 fw-bold text-dark">Amount</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  required
                  placeholder="Enter amount"
                  value={formData.amount}
                  onChange={(e) => setFormData((prev) => ({ ...prev, amount: e.target.value }))}
                  disabled={!formData.mess_fooding_header || (!isPeriodOpen && mode === 'create')}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light">
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            disabled={submitting || (!isPeriodOpen && mode === 'create' && formData.mess_fooding_header)}
            className="min-w-100">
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

export default MessFoodingDisbursementModal

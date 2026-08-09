
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { messFoodingCollectionApi } from '../utils/messFoodingCollectionApi'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'

const DataField = ({ label, value, icon, col = 6 }) => (
  <Col md={col} className="mb-3">
    <div className="p-2 border-bottom">
      <div className="fs-11 fw-bold text-muted text-uppercase mb-1 d-flex align-items-center gap-1">
        {icon && <IconifyIcon icon={icon} className="text-primary opacity-50" />}
        {label}
      </div>
      <div className="fs-14 fw-semibold text-dark">{value || 'N/A'}</div>
    </div>
  </Col>
)

const MessFoodingCollectionModal = ({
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
    employee: '',
    date: '',
    amount: '',
  })
  const [company, setCompany] = useState('')
  const [payPeriodId, setPayPeriodId] = useState('')
  const [formError, setFormError] = useTimedState('')

  const [headerList, setHeaderList] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [employees, setEmployees] = useState([])
  const [loadingUtils, setLoadingUtils] = useState(false)
  const [selectedHeaderDetail, setSelectedHeaderDetail] = useState(null)
  const [selectedPayPeriodDetail, setSelectedPayPeriodDetail] = useState(null)

  useEffect(() => {
    if (show) {
      if (initialData) {
        const headerInfo = initialData.mess_fooding_header_information || {}
        const employeeInfo = initialData.employee_information || {}

        setCompany(headerInfo.company_id || '')
        setPayPeriodId(headerInfo.pay_period_id || '')
        setFormData({
          mess_fooding_header: headerInfo.pk || initialData.mess_fooding_header || '',
          employee: employeeInfo.employee_id || initialData.employee || '',
          date: initialData.date || '',
          amount: initialData.amount || '',
        })
      } else {
        setCompany(defaultCompany || '')
        setPayPeriodId(defaultPayPeriod || '')
        setFormData({
          mess_fooding_header: defaultHeader || '',
          employee: '',
          date: '',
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
      if (!show || !company || mode === 'view') {
        setHeaderList([])
        setPayPeriods([])
        setEmployees([])
        return
      }
      setLoadingUtils(true)
      try {
        const params = { company_id: company }
        if (payPeriodId) params.pay_period_id = payPeriodId

        const data = await messFoodingCollectionApi.getUtils(params)
        if (active) {
          setHeaderList(data.mess_fooding_header || [])
          if (data.pay_periods) setPayPeriods(data.pay_periods)
          if (data.employees) setEmployees(data.employees)
        }
      } catch (err) {
        if (active) {
          setHeaderList([])
          setPayPeriods([])
          setEmployees([])
        }
      } finally {
        if (active) setLoadingUtils(false)
      }
    }
    loadUtils()
    return () => {
      active = false
    }
  }, [show, company, payPeriodId, mode])

  useEffect(() => {
    const header = formData.mess_fooding_header ? headerList.find((h) => String(h.pk) === String(formData.mess_fooding_header)) : null
    setSelectedHeaderDetail(header)

    let period = null
    if (payPeriodId) {
      period = payPeriods.find((p) => String(p.id) === String(payPeriodId))
    } else if (header) {
      period = payPeriods.find((p) => p.period_name === header.pay_period_name)
    }
    setSelectedPayPeriodDetail(period)
  }, [formData.mess_fooding_header, payPeriodId, headerList, payPeriods])

  useEffect(() => {
    if (mode === 'create' && selectedPayPeriodDetail?.start_date && !formData.date) {
      setFormData((prev) => ({ ...prev, date: selectedPayPeriodDetail.start_date }))
    }
  }, [selectedPayPeriodDetail, mode, formData.date])

  const isPeriodOpen = selectedPayPeriodDetail?.status === 'OPEN'
  const isView = mode === 'view'

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isView) return onHide()
    setFormError('')

    if (!formData.mess_fooding_header) return setFormError('Mess Fooding Header is required.')
    if (!formData.employee) return setFormError('Employee is required.')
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
        <Modal.Title className="fs-16 fw-bold">
          {isView ? 'Collection Entry Details' : mode === 'edit' ? 'Edit Collection Entry' : 'Add Collection Entry'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit} autoComplete="off">
        <Modal.Body className="p-4">
          {error && <div className="alert alert-danger py-2 fs-13">{error}</div>}
          {formError && <div className="alert alert-warning py-2 fs-13">{formError}</div>}

          {isView ? (
            <Row className="g-0">
              <DataField label="Employee" value={initialData?.employee_information?.employee_full_name} icon="solar:user-bold-duotone" col={12} />
              <DataField
                label="Department"
                value={initialData?.employee_information?.employee_department_name}
                icon="solar:shield-user-bold-duotone"
              />
              <DataField
                label="Designation"
                value={initialData?.employee_information?.employee_designation_name}
                icon="solar:medal-star-bold-duotone"
              />
              <DataField
                label="Company"
                value={initialData?.mess_fooding_header_information?.mess_fooding_company}
                icon="solar:buildings-bold-duotone"
                col={12}
              />
              <DataField
                label="Pay Period"
                value={initialData?.mess_fooding_header_information?.pay_period_name}
                icon="solar:calendar-date-bold-duotone"
              />
              <DataField
                label="Location"
                value={initialData?.mess_fooding_header_information?.mess_fooding_location}
                icon="solar:map-point-bold-duotone"
              />
              <DataField label="Date" value={formatDate(initialData?.date)} icon="solar:clock-circle-bold-duotone" />
              <DataField
                label="Amount"
                value={initialData?.amount ? `${Number(initialData.amount).toLocaleString()} BDT` : '0.00'}
                icon="solar:wad-of-money-bold-duotone"
              />
            </Row>
          ) : (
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
                    setFormData((prev) => ({ ...prev, mess_fooding_header: '', employee: '' }))
                  }}
                  placeholder="Select Company..."
                  disabled={mode !== 'create' || Boolean(defaultCompany)}
                />
              </Col>
              <Col md={6}>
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
                  disabled={!company || mode !== 'create'}
                />
              </Col>
              <Col md={6}>
                <UniversalSearchableDropdown
                  label="Mess Fooding Header"
                  required
                  options={headerList.map((h) => ({
                    value: h.pk,
                    label: `${h.mess_fooding_location} - ${h.pay_period_name}`,
                  }))}
                  value={formData.mess_fooding_header}
                  onChange={(e) => setFormData((prev) => ({ ...prev, mess_fooding_header: e.target.value }))}
                  placeholder={loadingUtils ? 'Loading...' : 'Select Header...'}
                  disabled={!company || loadingUtils || mode !== 'create'}
                />
              </Col>

              <Col md={12}>
                <UniversalSearchableDropdown
                  label="Employee"
                  required
                  options={employees.map((e) => ({
                    value: e.employee_id,
                    label: `${e.employee_full_name} (${e.employee_id})`,
                  }))}
                  value={formData.employee}
                  onChange={(e) => setFormData((prev) => ({ ...prev, employee: e.target.value }))}
                  placeholder={loadingUtils ? 'Loading...' : 'Select Employee...'}
                  disabled={!company || loadingUtils || mode !== 'create'}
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
                          <div className="fw-bold fs-13 text-dark">
                            Range: {formatDate(selectedPayPeriodDetail.start_date)} to {formatDate(selectedPayPeriodDetail.end_date)}
                          </div>
                          <div className="text-muted fs-11">
                            Pay Period Status:{' '}
                            <span className={`fw-bold text-${isPeriodOpen ? 'success' : 'danger'}`}>{selectedPayPeriodDetail.status}</span>
                          </div>
                        </div>
                      </div>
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
                    disabled={!formData.mess_fooding_header || isView || (!isPeriodOpen && mode === 'create')}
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
                    disabled={!formData.mess_fooding_header || isView || (!isPeriodOpen && mode === 'create')}
                  />
                </Form.Group>
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light">
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            {isView ? 'Close' : 'Cancel'}
          </AppButton>
          {!isView && (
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
          )}
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default MessFoodingCollectionModal

import React, { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'

const MessFoodingHeaderModal = ({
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
  defaultMessFooding = '',
}) => {
  const [formData, setFormData] = useState({
    mess_fooding: '',
    pay_period: '',
  })
  const [company, setCompany] = useState('')
  const [formError, setFormError] = useTimedState('')

  const [messFoodingList, setMessFoodingList] = useState([])
  const [payPeriodList, setPayPeriodList] = useState([])
  const [loadingUtils, setLoadingUtils] = useState(false)

  useEffect(() => {
    if (show) {
      if (initialData) {
        setCompany(initialData.pay_period_information?.company || '')
        setFormData({
          mess_fooding: initialData.mess_fooding_information?.pk || '',
          pay_period: initialData.pay_period_information?.id || '',
        })
      } else {
        setCompany(defaultCompany || '')
        setFormData({
          mess_fooding: defaultMessFooding || '',
          pay_period: defaultPayPeriod || '',
        })
      }
      setFormError('')
    }
  }, [show, initialData, defaultCompany, defaultPayPeriod, defaultMessFooding, setFormError])

  // Effect to load Setups and Pay Periods when Company changes
  useEffect(() => {
    let active = true
    const loadUtils = async () => {
      if (!show || !company) {
        setMessFoodingList([])
        setPayPeriodList([])
        return
      }
      setLoadingUtils(true)
      try {
        const data = await messFoodingHeaderApi.getUtils({ company_id: company })
        if (active) {
          setMessFoodingList(data.mess_fooding || [])
          setPayPeriodList(data.pay_periods || [])
        }
      } catch (err) {
        if (active) {
          setMessFoodingList([])
          setPayPeriodList([])
        }
      } finally {
        if (active) setLoadingUtils(false)
      }
    }
    loadUtils()
    return () => {
      active = false
    }
  }, [show, company])

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')

    if (!formData.mess_fooding) return setFormError('Mess Fooding is required.')
    if (!formData.pay_period) return setFormError('Pay Period is required.')

    onSave(formData)
  }

  return (
    <Modal show={show} onHide={onHide} backdrop="static" centered>
      <Modal.Header closeButton className="bg-light">
        <Modal.Title className="fs-16 fw-bold">{mode === 'edit' ? 'Edit Mess Fooding Header' : 'Add Mess Fooding Header'}</Modal.Title>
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
                options={companyOptions.map((c) => ({
 value: c.id,
label: c.name 
}))}
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value)
                  setFormData((prev) => ({
 ...prev,
mess_fooding: '',
pay_period: '' 
}))
                }}
                placeholder="Select Company..."
                disabled={mode === 'edit' || Boolean(defaultCompany)}
              />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Mess Fooding Setup"
                required
                options={messFoodingList.map((m) => ({
 value: m.pk,
label: m.location_name 
}))}
                value={formData.mess_fooding}
                onChange={(e) => setFormData((prev) => ({
 ...prev,
mess_fooding: e.target.value 
}))}
                placeholder={loadingUtils ? 'Loading setups...' : 'Select Setup...'}
                disabled={!company || loadingUtils}
              />
            </Col>
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Pay Period"
                required
                options={payPeriodList.map((p) => ({
 value: p.id,
label: p.period_name 
}))}
                value={formData.pay_period}
                onChange={(e) => setFormData((prev) => ({
 ...prev,
pay_period: e.target.value 
}))}
                placeholder={loadingUtils ? 'Loading periods...' : 'Select Period...'}
                disabled={!company || loadingUtils}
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

export default MessFoodingHeaderModal

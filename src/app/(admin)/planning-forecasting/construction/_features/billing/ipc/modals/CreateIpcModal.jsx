'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ipcApi } from '../../../../utils/constructionApi'

const n = (v) => Number(v) || 0

const CreateIpcModal = ({ show, onHide, companyId, onSaved }) => {
  const [contract, setContract] = useState('')
  const [picked, setPicked] = useState([])
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(ipcApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract_id',
      value: contract,
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
    },
    measurement: {
      dependsOn: 'contract',
      apiKey: 'measurement',
      valueKey: 'id',
      labelKey: 'measurement_no',
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setContract('')
      setPicked([])
      setForm({})
      handleClearFilters()
    }
  }, [show, handleClearFilters])

  const onContract = (id) => {
    setContract(id)
    setPicked([])
  }

  const gross = useMemo(() => {
    const list = options.measurement || []
    return list
      .filter((m) => picked.includes(String(m.id || m.value)))
      .reduce((s, m) => s + n(m.measured_value || m.measured_qty || 0), 0)
  }, [options.measurement, picked])

  const submit = async (e) => {
    e.preventDefault()
    if (!contract || picked.length === 0) {
      showToast('Pick a contract and at least one verified measurement.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await ipcApi.create({
        contract,
        measurements: picked,
        period_from: form.period_from || null,
        period_to: form.period_to || null,
        escalation_amount: form.escalation_amount ? Number(form.escalation_amount) : 0,
        vat_amount: form.vat_amount ? Number(form.vat_amount) : 0,
        tax_amount: form.tax_amount ? Number(form.tax_amount) : 0,
      })
      showToast('IPC created.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create IPC.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          New IPC (from verified measurements)
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3 mb-2">
            <Col md={6}>
              <Form.Label>Contract (active) <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.contract || []}
                fetchOptions={fetchers.contract}
                value={contract}
                onChange={(e) => onContract(e.target.value)}
                placeholder="Select contract"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={3}>
              <Form.Label>Period From</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.period_from || ''}
                onChange={(e) => setForm((f) => ({
                  ...f,
                  period_from: e.target.value 
                }))}
              />
            </Col>  
            <Col md={3}>
              <Form.Label>Period To</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.period_to || ''}
                onChange={(e) => setForm((f) => ({
                  ...f,
                  period_to: e.target.value 
                }))}
              />
            </Col>
          </Row>
          {contract && (
            <>
              <div className="mb-2">
                <Form.Label>Verified Measurements <span className="text-danger">*</span></Form.Label>
                <UniversalSearchableDropdown
                  options={options.measurement || []}
                  fetchOptions={fetchers.measurement}
                  value={picked}
                  onChange={(e) => setPicked(e.target.value || [])}
                  placeholder="Select verified measurements"
                  isMulti
                  showIcon={false}
                  valueKey="value"
                  labelKey="label"
                />
              </div>
              <Row className="g-3 mt-1">
                <Col md={3}>
                  <Form.Label className="small">Escalation</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    placeholder="0.000"
                    value={form.escalation_amount || ''}
                    onChange={(e) => setForm((f) => ({
                      ...f,
                      escalation_amount: e.target.value 
                    }))}
                  />
                </Col>
                <Col md={3}>
                  <Form.Label className="small">VAT</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    placeholder="0.000"
                    value={form.vat_amount || ''}
                    onChange={(e) => setForm((f) => ({
                      ...f,
                      vat_amount: e.target.value 
                    }))}
                  />
                </Col>
                <Col md={3}>
                  <Form.Label className="small">Withholding Tax</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    placeholder="0.000"
                    value={form.tax_amount || ''}
                    onChange={(e) => setForm((f) => ({
                      ...f,
                      tax_amount: e.target.value 
                    }))}
                  />
                </Col>
                <Col md={3} className="d-flex align-items-end">
                  <div>
                    <div className="text-muted small">Selected gross</div>
                    <div className="fw-bold">{formatAmount(gross)}</div>
                  </div>
                </Col>
              </Row>
            </>
          )}
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create IPC"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default CreateIpcModal

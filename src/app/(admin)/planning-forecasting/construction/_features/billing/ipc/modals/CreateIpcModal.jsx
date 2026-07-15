'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import InfoAlert from '@/components/ui/InfoAlert'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ipcApi, measurementApi } from '../../../../utils/constructionApi'

const n = (v) => Number(v) || 0

const CreateIpcModal = ({ show, onHide, companyId, onSaved }) => {
  const [contract, setContract] = useState('')
  const [measurements, setMeasurements] = useState([])
  const [picked, setPicked] = useState([])
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [loadingM, setLoadingM] = useState(false)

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
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setContract('')
      setMeasurements([])
      setPicked([])
      setForm({})
      handleClearFilters()
    }
  }, [show, handleClearFilters])

  const onContract = async (id) => {
    setContract(id)
    setPicked([])
    setMeasurements([])
    const contractsList = options.contract || []
    const c = contractsList.find((x) => String(x.id) === String(id))
    if (!c?.project_code) return
    setLoadingM(true)
    try {
      const d = await measurementApi.list({
        company_id: companyId,
        project_code: c.project_code,
        project: c.project_code,
        status: 'verified',
      })
      setMeasurements((d?.results || []).filter((m) => m.status === 'verified'))
    } catch {
      /* ignore */
    } finally {
      setLoadingM(false)
    }
  }

  const toggle = (id) => setPicked((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id])
  
  const gross = useMemo(
    () => measurements.filter((m) => picked.includes(m.id)).reduce((s, m) => s + n(m.measured_value), 0),
    [measurements, picked]
  )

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
              <Form.Control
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
              <Form.Control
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
              <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.62rem' }}>
                Verified Measurements
              </div>
              {loadingM ? (
                <div className="text-muted small">
                  <Spinner size="sm" animation="border" className="me-2" />
                  Loading…
                </div>
              ) : measurements.length === 0 ? (
                <InfoAlert variant="warning" className="mb-2">
                  No verified measurements on the project for this contract. Verify measurements first.
                </InfoAlert>
              ) : (
                <div className="border rounded" style={{
                maxHeight: 200,
                overflow: 'auto' 
                }}>
                  <Table size="sm" hover className="mb-0 align-middle">
                    <tbody>
                      {measurements.map((m) => (
                        <tr key={m.id} role="button" onClick={() => toggle(m.id)}>
                          <td style={{ width: 36 }}>
                            <Form.Check checked={picked.includes(m.id)} onChange={() => toggle(m.id)} />
                          </td>
                          <td className="font-monospace small">{m.measurement_no}</td>
                          <td className="small">{m.boq_code || '—'}</td>
                          <td className="small">{m.current_qty}</td>
                          <td className="small text-end">{formatAmount(m.measured_value || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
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

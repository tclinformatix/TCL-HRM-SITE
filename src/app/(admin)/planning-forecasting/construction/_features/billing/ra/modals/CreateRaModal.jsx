'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import LookupSelect from '../../../../components/LookupSelect'
import { raBillApi, subcontractPackageApi, lookupApi } from '../../../../utils/constructionApi'

const CreateRaModal = ({ show, onHide, companyId, onSaved }) => {
  const [packages, setPackages] = useState([])
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({})
      subcontractPackageApi.list({ company_id: companyId })
        .then((d) => setPackages(d?.results || []))
        .catch(() => {})
    }
  }, [show, companyId])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.package || !form.gross_work_value) {
      showToast('Package and gross work value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await raBillApi.create({
        package: form.package,
        work_order: form.work_order || null,
        subcontractor: form.subcontractor || null,
        gross_work_value: Number(form.gross_work_value),
        period_from: form.period_from || null,
        period_to: form.period_to || null,
        escalation_amount: form.escalation_amount ? Number(form.escalation_amount) : 0,
        material_recovery_amount: form.material_recovery_amount ? Number(form.material_recovery_amount) : 0,
        ait_amount: form.ait_amount ? Number(form.ait_amount) : 0,
        vat_amount: form.vat_amount ? Number(form.vat_amount) : 0,
      })
      showToast('RA bill created.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create RA bill.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const packageOptions = packages.map((p) => ({
    value: String(p.id),
    label: `${p.package_no} — ${p.title || p.scope_description || ''}`,
  }))

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Subcontractor RA Bill</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Package <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={packageOptions}
                value={form.package || ''}
                onChange={(e) => set('package', e.target.value)}
                placeholder="Select package"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Gross Work Value <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.gross_work_value || ''}
                onChange={(e) => set('gross_work_value', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <LookupSelect
                label="Subcontractor (override)"
                fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null}
                fetchKey={`sc-${companyId}-${show}`}
                value={form.subcontractor}
                onChange={(v) => set('subcontractor', v)}
                placeholder="Defaults to package's"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Period From</Form.Label>
              <Form.Control
                type="date"
                value={form.period_from || ''}
                onChange={(e) => set('period_from', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Period To</Form.Label>
              <Form.Control
                type="date"
                value={form.period_to || ''}
                onChange={(e) => set('period_to', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">Escalation</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.escalation_amount || ''}
                onChange={(e) => set('escalation_amount', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">Material Recovery</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.material_recovery_amount || ''}
                onChange={(e) => set('material_recovery_amount', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">AIT</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.ait_amount || ''}
                onChange={(e) => set('ait_amount', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">VAT</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.vat_amount || ''}
                onChange={(e) => set('vat_amount', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Create RA Bill'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateRaModal

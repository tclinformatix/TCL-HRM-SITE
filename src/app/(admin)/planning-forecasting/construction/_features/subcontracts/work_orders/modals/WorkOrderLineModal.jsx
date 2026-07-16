'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import { workOrderApi } from '../../../../utils/constructionApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import ModalFooter from '@/components/ui/ModalFooter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const WorkOrderLineModal = ({ show, onHide, workOrderId, project, companyId, line, onSaved }) => {
  const [form, setForm] = useState({
    boq_line: '',
    description: '',
    quantity: '',
    rate: '',
    amount: '',
    unit: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
  } = useDependencyDropdowns(workOrderApi.getUtils, {
    company: {
      value: companyId || '',
      queryParamKey: 'company_id',
    },
    project: {
      value: project || '',
      queryParamKey: 'project_code',
    },
    uom: {
      dependsOn: 'company',
      apiKey: 'uom',
      queryParamKey: 'company_id',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.symbol})`,
    },
    boq_line: {
      dependsOn: 'project',
      optionalDependsOn: 'company',
      apiKey: 'boq_line',
      queryParamKey: 'project_code',
      searchParam: 'boq_line_search',
      valueKey: 'id',
      labelKey: (item) => `${item.code} — ${item.item_name}`,
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      if (line) {
        setForm({
          boq_line: line.boq_line?.id || line.boq_line || '',
          description: line.description || '',
          quantity: line.quantity != null ? Number(line.quantity).toFixed(3) : '',
          rate: line.rate != null ? Number(line.rate).toFixed(3) : '',
          amount: line.amount != null ? Number(line.amount).toFixed(3) : '',
          unit: line.unit?.id || line.unit || '',
        })
      } else {
        setForm({
          boq_line: '',
          description: '',
          quantity: '',
          rate: '',
          amount: '',
          unit: '',
        })
      }
    }
  }, [show, line])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  // Auto-calculate amount when quantity or rate changes
  useEffect(() => {
    const q = Number(form.quantity)
    const r = Number(form.rate)
    if (!isNaN(q) && !isNaN(r) && form.quantity !== '' && form.rate !== '') {
      const computed = q * r
      set('amount', ceilTo3Decimals(computed).toFixed(3))
    }
  }, [form.quantity, form.rate])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.description) {
      showToast('Description is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        boq_line: form.boq_line || null,
        description: form.description,
        quantity: form.quantity ? ceilTo3Decimals(form.quantity).toFixed(3) : '0.000',
        rate: form.rate ? ceilTo3Decimals(form.rate).toFixed(3) : '0.000',
        amount: form.amount ? ceilTo3Decimals(form.amount).toFixed(3) : '0.000',
        unit: form.unit || '',
      }

      if (line?.id) {
        await workOrderApi.updateLine(line.id, payload)
        showToast('Work order line updated.', 'success')
      } else {
        await workOrderApi.addLine(workOrderId, payload)
        showToast('Work order line added.', 'success')
      }
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {line ? 'Edit Work Order Line' : 'Add Work Order Line'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>
                Description <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.description || ''}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Enter item description"
                required
              />
            </Col>
            <Col md={12}>
              <Form.Label>Link BOQ Line (optional)</Form.Label>
              <UniversalSearchableDropdown
                options={options.boq_line || []}
                value={form.boq_line || ''}
                onChange={(e) => set('boq_line', e.target.value)}
                placeholder={project ? "Select BOQ line" : "No project on work order"}
                disabled={!project}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.quantity || ''}
                onChange={(e) => set('quantity', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Unit</Form.Label>
              <UniversalSearchableDropdown
                options={options.uom || []}
                value={form.unit || ''}
                onChange={(e) => set('unit', e.target.value)}
                placeholder="Select Unit"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.rate || ''}
                onChange={(e) => set('rate', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={12}>
              <Form.Label>Amount (Auto-calculated)</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.amount || ''}
                onChange={(e) => set('amount', e.target.value)}
                placeholder="0.000"
                disabled
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={line ? 'Update Line' : 'Add Line'}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default WorkOrderLineModal

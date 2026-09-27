'use client'

import React, { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { variationOrderApi } from '../../../utils/constructionApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const VoLineModal = ({ show, onHide, voId, project, companyId, line, onSaved }) => {
  const [form, setForm] = useState({
    action: 'add',
    boq_line: '',
    new_item_code: '',
    new_item_desc: '',
    quantity: '',
    rate: '',
    amount: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(variationOrderApi.getUtils, {
    company: {
      value: companyId || '',
      queryParamKey: 'company_id',
    },
    project: {
      value: project || '',
      queryParamKey: 'project_code',
    },
    boq_line: {
      dependsOn: 'project',
      apiKey: 'boq_line',
      queryParamKey: 'project_code',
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
          action: line.action || 'add',
          boq_line: line.boq_line || '',
          new_item_code: line.new_item_payload?.code || '',
          new_item_desc: line.new_item_payload?.description || '',
          quantity: line.quantity != null ? Number(line.quantity).toFixed(3) : '',
          rate: line.rate != null ? Number(line.rate).toFixed(3) : '',
          amount: line.amount != null ? Number(line.amount).toFixed(3) : '',
        })
      } else {
        setForm({
          action: 'add',
          boq_line: '',
          new_item_code: '',
          new_item_desc: '',
          quantity: '',
          rate: '',
          amount: '',
        })
      }
      handleClearFilters()
    }
  }, [show, line, handleClearFilters])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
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
    if (form.action !== 'new_item' && !form.boq_line) {
      showToast('Please select a BOQ Line.', 'warning')
      return
    }
    if (form.action === 'new_item' && !form.new_item_code) {
      showToast('Please enter a New Item Code.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        action: form.action,
        boq_line: form.action !== 'new_item' ? form.boq_line : null,
        quantity: form.quantity ? ceilTo3Decimals(form.quantity).toFixed(3) : '0.000',
        rate: form.rate ? ceilTo3Decimals(form.rate).toFixed(3) : '0.000',
        amount: form.amount ? ceilTo3Decimals(form.amount).toFixed(3) : '0.000',
        new_item_payload: form.action === 'new_item' ? {
          code: form.new_item_code,
          description: form.new_item_desc || '',
        } : null,
      }

      if (line?.id) {
        await variationOrderApi.updateLine(line.id, payload)
        showToast('Variation order line updated.', 'success')
      } else {
        await variationOrderApi.addLine(voId, payload)
        showToast('Variation order line added.', 'success')
      }
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save VO line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const actions = [
    {
 value: 'add',
label: 'Add Quantity' 
},
    {
 value: 'omit',
label: 'Omit Quantity' 
},
    {
 value: 'rate_change',
label: 'Rate Change' 
},
    {
 value: 'new_item',
label: 'New Item' 
},
  ]

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {line ? 'Edit VO Line' : 'Add VO Line'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Action</Form.Label>
              <UniversalSearchableDropdown
                options={actions}
                value={form.action ?? ''}
                onChange={(e) => set('action', e.target.value)}
                placeholder="Select Action"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            {form.action !== 'new_item' ? (
              <Col md={6}>
                <Form.Label>BOQ Line <span className="text-danger">*</span></Form.Label>
                <UniversalSearchableDropdown
                  options={options.boq_line || []}
                  fetchOptions={fetchers.boq_line}
                  value={form.boq_line ?? ''}
                  onChange={(e) => set('boq_line', e.target.value)}
                  placeholder="Select BOQ Line"
                  showIcon={false}
                  valueKey="value"
                  labelKey="label"
                />
              </Col>
            ) : (
              <>
                <Col md={6}>
                  <Form.Label>New Item Code <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    value={form.new_item_code ?? ''}
                    onChange={(e) => set('new_item_code', e.target.value)}
                    placeholder="e.g. ITEM-001"
                    required
                  />
                </Col>
                <Col md={12}>
                  <Form.Label>New Item Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={form.new_item_desc ?? ''}
                    onChange={(e) => set('new_item_desc', e.target.value)}
                    placeholder="Enter item description"
                  />
                </Col>
              </>
            )}
            <Col md={4}>
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.quantity ?? ''}
                onChange={(e) => set('quantity', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Rate</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.rate ?? ''}
                onChange={(e) => set('rate', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Amount</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.amount ?? ''}
                onChange={(e) => set('amount', e.target.value)}
                placeholder="0.000"
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={line ? "Update Line" : "Add Line"}
          submitting={submitting}
          submitDisabled={form.action !== 'new_item' ? !form.boq_line : !form.new_item_code}
        />
      </Form>
    </Modal>
  )
}

export default VoLineModal

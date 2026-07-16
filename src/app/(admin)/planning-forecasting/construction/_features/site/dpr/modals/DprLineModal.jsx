'use client'

import React, { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { dprApi } from '../../utils/siteApi'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const LINE_TYPES = [
  {
 value: 'labour',
label: 'Labour' 
},
  {
 value: 'equipment',
label: 'Equipment' 
},
  {
 value: 'work_done',
label: 'Work Done' 
},
  {
 value: 'material',
label: 'Material' 
},
]

const DprLineModal = ({ show, onHide, dprId, project, companyId, line, onSaved }) => {
  const [form, setForm] = useState({
    line_type: 'work_done',
    trade_resource_ref: '',
    headcount: '',
    hours: '',
    boq_line: '',
    quantity_done: '',
    remarks: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(dprApi.getUtils, {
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
          line_type: line.line_type || 'work_done',
          trade_resource_ref: line.trade_resource_ref || '',
          headcount: line.headcount != null ? String(line.headcount) : '',
          hours: line.hours != null ? Number(line.hours).toFixed(3) : '',
          boq_line: line.boq_line || '',
          quantity_done: line.quantity_done != null ? Number(line.quantity_done).toFixed(3) : '',
          remarks: line.remarks || '',
        })
      } else {
        setForm({
          line_type: 'work_done',
          trade_resource_ref: '',
          headcount: '',
          hours: '',
          boq_line: '',
          quantity_done: '',
          remarks: '',
        })
      }
      handleClearFilters()
    }
  }, [show, line, handleClearFilters])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.line_type) {
      showToast('Line Type is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        line_type: form.line_type,
        trade_resource_ref: form.trade_resource_ref || '',
        headcount: form.headcount ? parseInt(form.headcount, 10) : null,
        hours: form.hours ? ceilTo3Decimals(form.hours).toFixed(3) : null,
        boq_line: form.boq_line || null,
        quantity_done: form.quantity_done ? ceilTo3Decimals(form.quantity_done).toFixed(3) : null,
        remarks: form.remarks || '',
      }

      if (line?.id) {
        await dprApi.updateLine(line.id, payload)
        showToast('DPR line updated.', 'success')
      } else {
        await dprApi.addLine(dprId, payload)
        showToast('DPR line added.', 'success')
      }
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save DPR line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const isLabourOrEquipment = form.line_type === 'labour' || form.line_type === 'equipment'

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          {line ? 'Edit DPR Line' : 'Add DPR Line'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Line Type <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={LINE_TYPES}
                value={form.line_type}
                onChange={(e) => set('line_type', e.target.value)}
                placeholder="Select Line Type"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>

            {isLabourOrEquipment ? (
              <>
                <Col md={6}>
                  <Form.Label>Resource / Trade Reference</Form.Label>
                  <Form.Control
                    value={form.trade_resource_ref}
                    onChange={(e) => set('trade_resource_ref', e.target.value)}
                    placeholder="e.g. Mason Crew, Excavator 01"
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Headcount</Form.Label>
                  <Form.Control
                    type="number"
                    step="1"
                    min="0"
                    value={form.headcount}
                    onChange={(e) => set('headcount', e.target.value)}
                    placeholder="e.g. 5"
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Hours</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.hours}
                    onChange={(e) => set('hours', e.target.value)}
                    placeholder="e.g. 40.0"
                  />
                </Col>
              </>
            ) : (
              <>
                <Col md={6}>
                  <Form.Label>BOQ Line</Form.Label>
                  <UniversalSearchableDropdown
                    options={options.boq_line || []}
                    fetchOptions={fetchers.boq_line}
                    value={form.boq_line}
                    onChange={(e) => set('boq_line', e.target.value)}
                    placeholder="Select BOQ Line"
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Quantity Done</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0"
                    value={form.quantity_done}
                    onChange={(e) => set('quantity_done', e.target.value)}
                    placeholder="0.000"
                  />
                </Col>
              </>
            )}

            <Col md={12}>
              <Form.Label>Remarks</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.remarks}
                onChange={(e) => set('remarks', e.target.value)}
                placeholder="Enter remarks"
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={line ? "Update Line" : "Add Line"}
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default DprLineModal

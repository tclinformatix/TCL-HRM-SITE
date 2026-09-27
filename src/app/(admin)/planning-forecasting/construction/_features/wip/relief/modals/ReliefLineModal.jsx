'use client'

import React, { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppModal from '@/components/ui/AppModal'
import { showToast } from '@/utils/toast'
import { wipApi } from '../../../../utils/wipApi'

const ReliefLineModal = ({ show, onHide, reliefId, companyId, line, onSaved }) => {
  const [form, setForm] = useState({
    cost_center: '',
    item_category: '',
    amount_base: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [costCenterOptions, setCostCenterOptions] = useState([])
  const [itemCategoryOptions, setItemCategoryOptions] = useState([])

  useEffect(() => {
    if (show && companyId) {
      wipApi.wipReliefUtils({
        company_id: companyId,
        cost_center: 'true',
      })
        .then((res) => {
          const list = res?.cost_center?.results || []
          setCostCenterOptions(list.map((c) => ({
            value: c.id,
            label: c.cost_center_name,
          })))
        })
        .catch((err) => console.error('Failed to load cost centers:', err))

      wipApi.wipReliefUtils({
        company_id: companyId,
        item_category: 'true',
      })
        .then((res) => {
          const list = res?.item_category?.results || []
          setItemCategoryOptions(list.map((c) => ({
            value: c.id,
            label: `${c.name} (${c.code})`,
          })))
        })
        .catch((err) => console.error('Failed to load item categories:', err))
    }
  }, [show, companyId])

  useEffect(() => {
    if (show) {
      if (line) {
        setForm({
          cost_center: line.cost_center || '',
          item_category: line.item_category || '',
          amount_base: line.amount_base != null ? String(line.amount_base) : '',
        })
      } else {
        setForm({
          cost_center: '',
          item_category: '',
          amount_base: '',
        })
      }
    }
  }, [show, line])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.item_category) {
      showToast('Please select an Item Category.', 'warning')
      return
    }
    if (!form.amount_base) {
      showToast('Please enter an Amount.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        cost_center: form.cost_center || null,
        item_category: form.item_category,
        amount_base: Number(form.amount_base),
      }

      if (line?.id) {
        await wipApi.updateReliefLine(line.id, payload)
        showToast('Relief line updated.', 'success')
      } else {
        await wipApi.addReliefLine(reliefId, payload)
        showToast('Relief line added.', 'success')
      }
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save relief line.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={line ? 'Edit Relief Line' : 'Add Relief Line'}
      onSubmit={submit}
      submitting={submitting}
      submitDisabled={!form.item_category || !form.amount_base}
      submitLabel={line ? 'Update Line' : 'Add Line'}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label>Cost Center</Form.Label>
          <UniversalSearchableDropdown
            options={costCenterOptions}
            value={form.cost_center ?? ''}
            onChange={(e) => set('cost_center', e.target.value)}
            placeholder="Select cost center (optional)"
            showIcon={false}
          />
        </Col>
        <Col md={12}>
          <Form.Label>Item Category <span className="text-danger">*</span></Form.Label>
          <UniversalSearchableDropdown
            options={itemCategoryOptions}
            value={form.item_category ?? ''}
            onChange={(e) => set('item_category', e.target.value)}
            placeholder="Select item category"
            showIcon={false}
          />
        </Col>
        <Col md={12}>
          <Form.Label>Amount <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="number"
            step="0.001"
            value={form.amount_base ?? ''}
            onChange={(e) => set('amount_base', e.target.value)}
            placeholder="0.000"
            required
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default ReliefLineModal

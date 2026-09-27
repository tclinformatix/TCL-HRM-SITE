'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppModal from '@/components/ui/AppModal'
import { wipApi } from '../../../../utils/wipApi'
import { showToast } from '@/utils/toast'

const EditReliefModal = ({ show, onHide, relief, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [contractOptions, setContractOptions] = useState([])
  const [triggerOptions, setTriggerOptions] = useState([])

  useEffect(() => {
    if (show && relief) {
      setForm({
        contract: relief.contract || '',
        trigger: relief.trigger || 'manual',
        relief_date: relief.relief_date || '',
        narration: relief.narration || '',
      })
    }
  }, [show, relief])

  useEffect(() => {
    if (show && companyId) {
      wipApi.wipReliefUtils({
        company_id: companyId,
        contract: 'true',
        static: 'true',
      })
        .then((res) => {
          const list = res?.contract?.results || []
          setContractOptions(list.map((c) => ({
            value: c.id,
            label: `${c.contract_no} — ${c.title}`,
          })))
          const triggerChoiceMap = res?.trigger_choice || {}
          setTriggerOptions(
            Object.entries(triggerChoiceMap).map(([value, label]) => ({
              value,
              label,
            }))
          )
        })
        .catch((err) => console.error('Failed to load contract options:', err))
    }
  }, [show, companyId])

  const set = (k, v) =>
    setForm((f) => {
      const next = { ...f }
      next[k] = v
      return next
    })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.relief_date) {
      showToast('Relief date is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await wipApi.updateRelief(relief.id, {
        contract: form.contract || null,
        trigger: form.trigger || 'manual',
        relief_date: form.relief_date,
        narration: form.narration || '',
      })
      showToast('Relief document updated.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to update relief.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit WIP Relief"
      onSubmit={submit}
      submitting={submitting}
      submitLabel="Save"
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label>Contract</Form.Label>
          <UniversalSearchableDropdown
            options={contractOptions}
            value={form.contract || ''}
            onChange={(e) => set('contract', e.target.value)}
            placeholder="No contract (optional)"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Trigger</Form.Label>
          <UniversalSearchableDropdown
            options={triggerOptions}
            value={form.trigger || 'manual'}
            onChange={(e) => set('trigger', e.target.value)}
            placeholder="Select Trigger"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <Form.Label>Relief Date <span className="text-danger">*</span></Form.Label>
          <UniversalDatePicker
            type="date"
            value={form.relief_date || ''}
            onChange={(e) => set('relief_date', e.target.value)}
          />
        </Col>
        <Col md={12}>
          <Form.Label>Narration</Form.Label>
          <Form.Control
            as="textarea"
            rows={2}
            value={form.narration || ''}
            onChange={(e) => set('narration', e.target.value)}
          />
        </Col>
      </Row>
    </AppModal>
  )
}

export default EditReliefModal

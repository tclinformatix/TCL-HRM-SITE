'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppModal from '@/components/ui/AppModal'
import { wipApi } from '../../../../utils/wipApi'
import { showToast } from '@/utils/toast'

const CreateReliefModal = ({ show, onHide, project, projectOptions, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [contractOptions, setContractOptions] = useState([])
  const [triggerOptions, setTriggerOptions] = useState([])

  useEffect(() => {
    if (show) {
      setForm({
        project: project || '',
        trigger: 'manual',
        relief_date: new Date().toISOString().slice(0, 10),
        narration: '',
      })
    }
  }, [show, project])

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
    if (!form.project) {
      showToast('Project is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await wipApi.createRelief({
        project: form.project,
        contract: form.contract || null,
        trigger: form.trigger || 'manual',
        relief_date: form.relief_date || null,
        narration: form.narration || '',
      })
      showToast('Relief document created (draft).', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create relief.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="New WIP Relief"
      onSubmit={submit}
      submitting={submitting}
      submitLabel="Create"
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Label>
            Project <span className="text-danger">*</span>
          </Form.Label>
          <UniversalSearchableDropdown
            options={projectOptions}
            value={form.project || ''}
            onChange={(e) => set('project', e.target.value)}
            placeholder="Select project"
            showIcon={false}
          />
        </Col>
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
          <Form.Label>Relief Date</Form.Label>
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

export default CreateReliefModal

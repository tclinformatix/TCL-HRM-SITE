'use client'

import { useEffect, useState, useMemo } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import { useParams } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import { riskResponseApi } from '../../utils/riskApi'

export default function ResponsesModal({
  show,
  onHide,
  risk,
  can,
  projectCode: propProjectCode,
  onSuccess,
}) {
  const params = useParams()
  const projectCode = propProjectCode || (params?.code ? decodeURIComponent(params.code) : '')

  const [adding, setAdding] = useState(false)
  const [utilsData, setUtilsData] = useState({
    response_kinds: {},
    effectiveness: {},
    status: {},
    companies: [],
    employee: [],
  })
  const [utilsLoading, setUtilsLoading] = useState(false)

  const [form, setForm] = useState({
    response_kind: 'mitigation',
    action_description: '',
    owner: '',
    due_date: '',
    status: 'planned',
    cost_estimate: '',
    effectiveness: 'medium',
    trigger_condition: '',
  })

  // Fetch response utilities / dropdowns
  useEffect(() => {
    if (show && projectCode) {
      setUtilsLoading(true)
      riskResponseApi
        .utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
            // Apply defaults if available
            const kinds = Object.keys(res.response_kinds || {})
            const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation'
            
            const effs = Object.keys(res.effectiveness || {})
            const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium'
            
            const statuses = Object.keys(res.status || {})
            const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned'
            
            setForm((f) => ({
              ...f,
              response_kind: defaultKind,
              effectiveness: defaultEff,
              status: defaultStatus,
            }))
          }
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load response options.', 'danger')
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [show, projectCode])

  // Map options for dropdown select
  const kindOptions = useMemo(() => {
    return Object.entries(utilsData.response_kinds || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.response_kinds])

  const effectivenessOptions = useMemo(() => {
    return Object.entries(utilsData.effectiveness || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.effectiveness])

  const employeeOptions = useMemo(() => {
    return (utilsData.employee || []).map((e) => ({
      value: e.employee_id,
      label: `${e.employee_full_name} (${e.employee_id})`,
    }))
  }, [utilsData.employee])

  const statusOptions = useMemo(() => {
    return Object.entries(utilsData.status || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.status])

  // Create response
  const add = async (e) => {
    e.preventDefault()
    if (!form.action_description.trim()) {
      return showToast('Describe the action.', 'danger')
    }
    const isContingencyOrFallback = ['contingency', 'fallback'].includes(form.response_kind)
    if (isContingencyOrFallback && !form.trigger_condition.trim()) {
      return showToast('Trigger condition is required for contingency/fallback responses.', 'danger')
    }

    if (form.cost_estimate === '' || form.cost_estimate == null || isNaN(Number(form.cost_estimate))) {
      return showToast('Cost estimate is required.', 'danger')
    }

    setAdding(true)
    try {
      const payload = {
        risk: risk.id,
        response_kind: form.response_kind,
        action_description: form.action_description.trim(),
        owner: form.owner || null,
        due_date: form.due_date || null,
        status: form.status,
        cost_estimate: Number(form.cost_estimate),
        effectiveness: form.effectiveness,
      }
      
      if (isContingencyOrFallback) {
        payload.trigger_condition = form.trigger_condition.trim()
      }

      await riskResponseApi.create(payload)
      showToast('Response added.', 'success')
      
      // Reset form keeping the defaults
      const kinds = Object.keys(utilsData.response_kinds || {})
      const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation'
      const effs = Object.keys(utilsData.effectiveness || {})
      const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium'
      const statuses = Object.keys(utilsData.status || {})
      const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned'

      setForm({
        response_kind: defaultKind,
        action_description: '',
        owner: '',
        due_date: '',
        status: defaultStatus,
        cost_estimate: '',
        effectiveness: defaultEff,
        trigger_condition: '',
      })

      if (onSuccess) onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to add response.', 'danger')
    } finally {
      setAdding(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Add Response · {risk?.risk_ref} ({risk?.title})
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {can.create && (
          <Form onSubmit={add}>
            <Row className="g-3">
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={kindOptions}
                  value={form.response_kind || ''}
                  label="Kind"
                  onChange={(e) => setForm((f) => ({ ...f, response_kind: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={6}>
                <Form.Label>Action Description <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={form.action_description || ''}
                  onChange={(e) => setForm((f) => ({ ...f, action_description: e.target.value }))}
                  placeholder="Describe the action to be taken..."
                />
              </Col>
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={employeeOptions}
                  value={form.owner || ''}
                  label="Owner"
                  onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                  placeholder="Select Owner"
                  showIcon={false}
                />
              </Col>

              <Col md={3}>
                <Form.Label>Due Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.due_date || ''}
                  onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                />
              </Col>
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={statusOptions}
                  value={form.status || ''}
                  label="Status"
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={3}>
                <Form.Label>Cost Estimate <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={form.cost_estimate || ''}
                  onChange={(e) => setForm((f) => ({ ...f, cost_estimate: e.target.value }))}
                  placeholder="0.000"
                />
              </Col>
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={effectivenessOptions}
                  value={form.effectiveness || ''}
                  label="Effectiveness"
                  onChange={(e) => setForm((f) => ({ ...f, effectiveness: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>

              {['contingency', 'fallback'].includes(form.response_kind) && (
                <Col md={12}>
                  <Form.Label>Trigger Condition <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={form.trigger_condition || ''}
                    onChange={(e) => setForm((f) => ({ ...f, trigger_condition: e.target.value }))}
                    placeholder="e.g. Vendor delay confirmed > 7 days"
                  />
                </Col>
              )}

              <Col md={12} className="text-end mt-4">
                <AppButton
                  variant="primary"
                  type="submit"
                  icon="solar:add-circle-broken"
                  loading={adding}
                >
                  Add Response
                </AppButton>
              </Col>
            </Row>
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <AppButton variant="light" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

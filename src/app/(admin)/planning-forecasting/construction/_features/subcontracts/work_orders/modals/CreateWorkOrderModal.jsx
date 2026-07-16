'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import LookupSelect from '../../../../components/LookupSelect'
import { showToast } from '@/utils/toast'
import { workOrderApi, lookupApi } from '../../../../utils/constructionApi'
import ModalFooter from '@/components/ui/ModalFooter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const CreateWorkOrderModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    hasMoreMap,
    nextUrlMap,
  } = useDependencyDropdowns(workOrderApi.getUtils, {
    company: {
      value: show ? companyId : '',
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
  }, {
    syncUrl: false,
  })

  const issuedToTypeOptions = [
    {
      value: 'subcontractor',
      label: 'Subcontractor',
    },
    {
      value: 'own_team',
      label: 'Own Team',
    },
  ]

  useEffect(() => {
    if (show) setForm({ issued_to_type: 'subcontractor' })
  }, [show])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.value) {
      showToast('Project and value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await workOrderApi.create({
        company: companyId,
        project: form.project,
        package: form.package || null,
        issued_to_type: form.issued_to_type,
        subcontractor: form.subcontractor || null,
        team: form.team || null,
        scope_description: form.scope_description || '',
        schedule_task: form.schedule_task || null,
        start_date: form.start_date || null,
        due_date: form.due_date || null,
        value: Number(form.value),
      })
      showToast('Work order created.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create work order.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Work Order</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Project <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                hasMore={hasMoreMap.project}
                nextUrl={nextUrlMap.project}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select Project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>
                Value <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.value || ''}
                onChange={(e) => set('value', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Issued To</Form.Label>
              <UniversalSearchableDropdown
                options={issuedToTypeOptions}
                value={form.issued_to_type || ''}
                onChange={(e) => set('issued_to_type', e.target.value)}
                placeholder="Select Issued To"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              {form.issued_to_type === 'own_team' ? (
                <>
                  <Form.Label>Team</Form.Label>
                  <Form.Control
                    value={form.team || ''}
                    onChange={(e) => set('team', e.target.value)}
                    placeholder="Enter team ID"
                  />
                </>
              ) : (
                <LookupSelect
                  label="Subcontractor"
                  fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null}
                  fetchKey={`sc-${companyId}-${show}-${form.issued_to_type}`}
                  value={form.subcontractor}
                  onChange={(v) => set('subcontractor', v)}
                  placeholder="Select subcontractor"
                />
              )}
            </Col>
            <Col md={6}>
              <Form.Label>Package</Form.Label>
              <Form.Control
                value={form.package || ''}
                onChange={(e) => set('package', e.target.value)}
                placeholder="Enter package ID (optional)"
              />
            </Col>
            <Col md={3}>
              <Form.Label>Start Date</Form.Label>
              <Form.Control
                type="date"
                value={form.start_date || ''}
                onChange={(e) => set('start_date', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Due Date</Form.Label>
              <Form.Control
                type="date"
                value={form.due_date || ''}
                onChange={(e) => set('due_date', e.target.value)}
              />
            </Col>
            <Col md={12}>
              <Form.Label>Scope Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.scope_description || ''}
                onChange={(e) => set('scope_description', e.target.value)}
                placeholder="Enter work scope description..."
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default CreateWorkOrderModal

'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import LookupSelect from '../../../../components/LookupSelect'
import { showToast } from '@/utils/toast'
import { subcontractPackageApi, lookupApi } from '../../../../utils/constructionApi'
import ModalFooter from '@/components/ui/ModalFooter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const CreatePackageModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
  } = useDependencyDropdowns(subcontractPackageApi.getUtils, {
    company: {
      value: (show && companyId) ? companyId : '',
      queryParamKey: 'company_id',
    },
    execution_mode: {
      dependsOn: 'company',
      apiKey: 'execution_mode',
      queryParamKey: 'company_id',
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) setForm({
      execution_mode: 'subcontract',
      is_back_to_back: false 
    })
  }, [show])

  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))
  const num = (v) => (v === '' || v == null ? null : Number(v))

  const submit = async (e) => {
    e.preventDefault()
    const isSubcontract = form.execution_mode === 'subcontract'
    if (!form.project || !form.title || (isSubcontract && !form.subcontractor) || !form.package_value) {
      showToast(isSubcontract ? 'Project, title, subcontractor and value are required.' : 'Project, title and value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await subcontractPackageApi.create({
        company: companyId,
        project: form.project,
        execution_mode: form.execution_mode,
        subcontractor: isSubcontract ? form.subcontractor : null,
        title: form.title,
        package_value: Number(form.package_value),
        retention_pct: num(form.retention_pct),
        advance_pct: num(form.advance_pct),
        advance_recovery_pct: num(form.advance_recovery_pct),
        is_back_to_back: !!form.is_back_to_back,
      })
      showToast('Package created.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create package.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Subcontract Package</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Project <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select Project"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.title || ''}
                onChange={(e) => set('title', e.target.value)}
                placeholder="Enter package title"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Execution Mode</Form.Label>
              <UniversalSearchableDropdown
                options={options.execution_mode || []}
                value={form.execution_mode || ''}
                onChange={(e) => set('execution_mode', e.target.value)}
                placeholder="Select Mode"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <LookupSelect
                label="Subcontractor"
                required={form.execution_mode === 'subcontract'}
                fetcher={form.execution_mode === 'subcontract' && companyId ? () => lookupApi.subcontractors(companyId) : null}
                fetchKey={`sc-${companyId}-${show}-${form.execution_mode}`}
                value={form.subcontractor || ''}
                onChange={(v) => set('subcontractor', v)}
                placeholder="Select subcontractor"
                disabledHint="Disabled for Self-execution"
              />
            </Col>
            <Col md={6}>
              <Form.Label>
                Package Value <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.package_value || ''}
                onChange={(e) => set('package_value', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Retention %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.retention_pct || ''}
                onChange={(e) => set('retention_pct', e.target.value)}
                placeholder="0.00"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Advance %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.advance_pct || ''}
                onChange={(e) => set('advance_pct', e.target.value)}
                placeholder="0.00"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Adv. Recovery %</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={form.advance_recovery_pct || ''}
                onChange={(e) => set('advance_recovery_pct', e.target.value)}
                placeholder="0.00"
              />
            </Col>
            <Col md={12}>
              <Form.Check
                label="Back-to-back package"
                checked={!!form.is_back_to_back}
                onChange={(e) => set('is_back_to_back', e.target.checked)}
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

export default CreatePackageModal

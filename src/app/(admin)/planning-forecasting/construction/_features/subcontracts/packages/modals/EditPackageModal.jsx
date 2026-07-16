'use client'

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { subcontractPackageApi } from '../../utils/subcontractApi'
import ModalFooter from '@/components/ui/ModalFooter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const EditPackageModal = ({ show, onHide, detail, onSaved }) => {
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || detail?.company || ''
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
  } = useDependencyDropdowns(subcontractPackageApi.getUtils, {
    company: {
      value: show ? companyId : '',
      queryParamKey: 'company_id',
    },
    currency: {
      dependsOn: 'company',
      apiKey: 'currency',
      queryParamKey: 'company_id',
      searchParam: 'currency_search',
      valueKey: 'id',
      labelKey: (item) => `${item.currency_name} (${item.currency_code})`,
    },
    execution_mode: {
      dependsOn: 'company',
      apiKey: 'static',
      responseKey: 'execution_mode',
    },
    subcontractor: {
      dependsOn: 'company',
      apiKey: 'vendor',
      queryParamKey: 'company_id',
      searchParam: 'vendor_search',
      valueKey: 'id',
      labelKey: (item) => {
        const name = item.supplier_name || item.name || ''
        const code = item.vendor_code || ''
        if (name && code) return `${name} - ${code}`
        return name || code || `Vendor (${item.id ? item.id.substring(0, 8) : ''})`
      },
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show && detail) {
      setForm({
        title: detail.title || '',
        execution_mode: detail.execution_mode || 'subcontract',
        subcontractor: detail.subcontractor?.id || '',
        package_value: detail.package_value != null ? ceilTo3Decimals(detail.package_value).toFixed(3) : '',
        currency: detail.currency || '',
        retention_pct: detail.retention_pct != null ? Number(detail.retention_pct).toFixed(2) : '',
        advance_pct: detail.advance_pct != null ? Number(detail.advance_pct).toFixed(2) : '',
        advance_recovery_pct: detail.advance_recovery_pct != null ? Number(detail.advance_recovery_pct).toFixed(2) : '',
        is_back_to_back: !!detail.is_back_to_back,
      })
    }
  }, [show, detail])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const num = (v) => (v === '' || v == null ? null : Number(v))

  const submit = async (e) => {
    e.preventDefault()
    const isSubcontract = form.execution_mode === 'subcontract'
    if (!form.title || (isSubcontract && !form.subcontractor) || !form.package_value) {
      showToast(isSubcontract ? 'Title, subcontractor and value are required.' : 'Title and value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      await subcontractPackageApi.update(detail.id, {
        execution_mode: form.execution_mode,
        subcontractor: isSubcontract ? form.subcontractor : null,
        title: form.title,
        package_value: Number(form.package_value),
        currency: form.currency || null,
        retention_pct: num(form.retention_pct),
        advance_pct: num(form.advance_pct),
        advance_recovery_pct: num(form.advance_recovery_pct),
        is_back_to_back: !!form.is_back_to_back,
      })
      showToast('Package updated successfully.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to update package.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Edit Subcontract Package</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                value={form.title || ''}
                onChange={(e) => set('title', e.target.value)}
                placeholder="Enter package title"
                required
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
                valueKey="id"
                labelKey="name"
              />
            </Col>
            <Col md={6}>
              <Form.Label>
                Subcontractor <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={options.subcontractor || []}
                value={form.subcontractor || ''}
                onChange={(e) => set('subcontractor', e.target.value)}
                placeholder="Select subcontractor"
                disabled={form.execution_mode !== 'subcontract'}
                showIcon={false}
                valueKey="value"
                labelKey="label"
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
                required
              />
            </Col>
            <Col md={6}>
              <Form.Label>Currency</Form.Label>
              <UniversalSearchableDropdown
                options={options.currency || []}
                value={form.currency || ''}
                onChange={(e) => set('currency', e.target.value)}
                placeholder="Select Currency"
                showIcon={false}
                valueKey="value"
                labelKey="label"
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
          submitLabel="Update"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default EditPackageModal

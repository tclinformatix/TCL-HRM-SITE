'use client';

import UniversalDatePicker from '@/components/form/UniversalDatePicker'
 

import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { raBillApi } from '../../../../utils/constructionApi'

const CreateRaModal = ({ show, onHide, companyId, onSaved }) => {
  const [projectCode, setProjectCode] = useState('')
  const [packageId, setPackageId] = useState('')
  const [workOrderId, setWorkOrderId] = useState('')
  const [subcontractorId, setSubcontractorId] = useState('')
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    handleClearFilters,
  } = useDependencyDropdowns(raBillApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      value: projectCode,
      valueKey: 'project_code',
      labelKey: 'project_name',
    },
    package: {
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'subcontractor_package_id',
      value: packageId,
      valueKey: 'id',
      labelKey: (p) => `${p.package_no} — ${p.title || ''}`,
    },
    work_order: {
      dependsOn: 'project',
      optionalDependsOn: 'package',
      apiKey: 'work_order',
      value: workOrderId,
      valueKey: 'id',
      labelKey: 'wo_no',
    },
    subcontractor: {
      dependsOn: 'company',
      apiKey: 'vendor',
      value: subcontractorId,
      valueKey: 'id',
      labelKey: 'vendor_code',
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      setProjectCode('')
      setPackageId('')
      setWorkOrderId('')
      setSubcontractorId('')
      setForm({})
      handleClearFilters()
    }
  }, [show, handleClearFilters])

  const onProject = (code) => {
    setProjectCode(code)
    setPackageId('')
    setWorkOrderId('')
  }

  const onPackageChange = (id) => {
    setPackageId(id)
    setWorkOrderId('')
  }

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!packageId || !form.gross_work_value) {
      showToast('Package and gross work value are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await raBillApi.create({
        package: packageId,
        work_order: workOrderId || null,
        subcontractor: subcontractorId || null,
        gross_work_value: Number(form.gross_work_value),
        period_from: form.period_from || null,
        period_to: form.period_to || null,
        escalation_amount: form.escalation_amount ? Number(form.escalation_amount) : 0,
        material_recovery_amount: form.material_recovery_amount ? Number(form.material_recovery_amount) : 0,
        ait_amount: form.ait_amount ? Number(form.ait_amount) : 0,
        vat_amount: form.vat_amount ? Number(form.vat_amount) : 0,
      })
      showToast('RA bill created successfully.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create RA bill.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Subcontractor RA Bill</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Project <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                value={projectCode}
                onChange={(e) => onProject(e.target.value)}
                placeholder="Select project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Package <span className="text-danger">*</span></Form.Label>
              <UniversalSearchableDropdown
                options={options.package || []}
                fetchOptions={fetchers.package}
                value={packageId}
                onChange={(e) => onPackageChange(e.target.value)}
                placeholder={projectCode ? "Select package" : "Select project first"}
                showIcon={false}
                disabled={!projectCode}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Work Order</Form.Label>
              <UniversalSearchableDropdown
                options={options.work_order || []}
                fetchOptions={fetchers.work_order}
                value={workOrderId}
                onChange={(e) => setWorkOrderId(e.target.value)}
                placeholder={projectCode ? "Select work order" : "Select project first"}
                showIcon={false}
                disabled={!projectCode}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Subcontractor (override)</Form.Label>
              <UniversalSearchableDropdown
                options={options.subcontractor || []}
                fetchOptions={fetchers.subcontractor}
                value={subcontractorId}
                onChange={(e) => setSubcontractorId(e.target.value)}
                placeholder="Defaults to package's"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Gross Work Value <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.gross_work_value || ''}
                onChange={(e) => set('gross_work_value', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Period From</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.period_from || ''}
                onChange={(e) => set('period_from', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Period To</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.period_to || ''}
                onChange={(e) => set('period_to', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">Escalation</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.escalation_amount || ''}
                onChange={(e) => set('escalation_amount', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">Material Recovery</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.material_recovery_amount || ''}
                onChange={(e) => set('material_recovery_amount', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">AIT (Withholding Tax)</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.ait_amount || ''}
                onChange={(e) => set('ait_amount', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small">VAT</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.vat_amount || ''}
                onChange={(e) => set('vat_amount', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Create RA Bill"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default CreateRaModal

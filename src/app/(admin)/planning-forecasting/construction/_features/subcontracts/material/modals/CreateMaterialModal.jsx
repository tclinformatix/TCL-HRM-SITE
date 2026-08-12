'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { materialToScApi } from '../../../../utils/constructionApi'
import ModalFooter from '@/components/ui/ModalFooter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const CreateMaterialModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({
    project: '',
    package: '',
    work_order: '',
    subcontractor: '',
    material_issue_ref: '',
    item_ref: '',
    issued_qty: '',
    issue_value: '',
    issue_date: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const {
    options,
    fetchers,
    hasMoreMap,
    nextUrlMap,
  } = useDependencyDropdowns(materialToScApi.getUtils, {
    company: {
      value: show ? companyId : '',
      queryParamKey: 'company_id',
    },
    project: {
      value: form.project || '',
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    package: {
      value: form.package || '',
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'project_code',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
    },
    work_order: {
      value: form.work_order || '',
      dependsOn: 'project',
      apiKey: 'work_order',
      queryParamKey: 'project_code',
      valueKey: 'id',
      labelKey: 'wo_no',
    },
    subcontractor: {
      value: form.subcontractor || '',
      dependsOn: 'company',
      apiKey: 'vendor',
      queryParamKey: 'company_id',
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
    if (show) {
      setForm({
        project: '',
        package: '',
        work_order: '',
        subcontractor: '',
        material_issue_ref: '',
        item_ref: '',
        issued_qty: '',
        issue_value: '',
        issue_date: new Date().toISOString().slice(0, 10),
      })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const handleProjectChange = (e) => {
    const val = e.target.value
    setForm((f) => ({
      ...f,
      project: val,
      package: '',
      work_order: '',
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!companyId) {
      showToast('Company context is missing.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      await materialToScApi.create({
        company: companyId,
        package: form.package || null,
        work_order: form.work_order || null,
        subcontractor: form.subcontractor || null,
        material_issue_ref: form.material_issue_ref || null,
        item_ref: form.item_ref || null,
        issued_qty: form.issued_qty ? ceilTo3Decimals(form.issued_qty).toFixed(3) : '0.000',
        issue_value: form.issue_value ? ceilTo3Decimals(form.issue_value).toFixed(3) : '0.000',
        issue_date: form.issue_date || null,
      })
      showToast('Material issue recorded successfully.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to record material issue.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Issue Material to Subcontractor</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Project</Form.Label>
              <UniversalSearchableDropdown
                options={options.project || []}
                fetchOptions={fetchers.project}
                hasMore={hasMoreMap.project}
                nextUrl={nextUrlMap.project}
                value={form.project || ''}
                onChange={handleProjectChange}
                placeholder="Select Project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Package</Form.Label>
              <UniversalSearchableDropdown
                options={options.package || []}
                fetchOptions={fetchers.package}
                hasMore={hasMoreMap.package}
                nextUrl={nextUrlMap.package}
                value={form.package || ''}
                onChange={(e) => set('package', e.target.value)}
                placeholder="Select Package"
                disabled={!form.project}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Work Order</Form.Label>
              <UniversalSearchableDropdown
                options={options.work_order || []}
                fetchOptions={fetchers.work_order}
                hasMore={hasMoreMap.work_order}
                nextUrl={nextUrlMap.work_order}
                value={form.work_order || ''}
                onChange={(e) => set('work_order', e.target.value)}
                placeholder="Select Work Order"
                disabled={!form.project}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Subcontractor</Form.Label>
              <UniversalSearchableDropdown
                options={options.subcontractor || []}
                fetchOptions={fetchers.subcontractor}
                hasMore={hasMoreMap.subcontractor}
                nextUrl={nextUrlMap.subcontractor}
                value={form.subcontractor || ''}
                onChange={(e) => set('subcontractor', e.target.value)}
                placeholder="Select Subcontractor"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Item Ref / Name</Form.Label>
              <Form.Control
                type="text"
                value={form.item_ref || ''}
                onChange={(e) => set('item_ref', e.target.value)}
                placeholder="e.g. Cement OPC, Rebar 16mm"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Material Issue Ref</Form.Label>
              <Form.Control
                type="text"
                value={form.material_issue_ref || ''}
                onChange={(e) => set('material_issue_ref', e.target.value)}
                placeholder="e.g. MI-2026-001"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Issued Qty</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.issued_qty || ''}
                onChange={(e) => set('issued_qty', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Issue Value</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.issue_value || ''}
                onChange={(e) => set('issue_value', e.target.value)}
                placeholder="0.000"
              />
            </Col>
            <Col md={4}>
              <Form.Label>Issue Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.issue_date || ''}
                onChange={(e) => set('issue_date', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel="Record"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default CreateMaterialModal

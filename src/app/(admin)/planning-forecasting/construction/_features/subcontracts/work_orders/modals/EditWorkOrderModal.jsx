'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { workOrderApi } from '../../../../utils/constructionApi'
import ModalFooter from '@/components/ui/ModalFooter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const EditWorkOrderModal = ({ show, onHide, detail, onSaved }) => {
  const [form, setForm] = useState({
    value: '',
    issued_to_type: 'subcontractor',
    subcontractor: '',
    team: '',
    package: '',
    schedule: '',
    schedule_task: '',
    start_date: '',
    due_date: '',
    scope_description: '',
    wo_no: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const companyId = detail?.company || ''
  const projectCode = detail?.project_code || detail?.project || ''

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
      value: show ? projectCode : '',
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
    },
    package: {
      value: form.package || '',
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'project_code',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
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
    team: {
      value: form.team || '',
      dependsOn: 'company',
      apiKey: 'team',
      queryParamKey: 'company_id',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.code})`,
    },
    schedule: {
      value: form.schedule || '',
      dependsOn: 'project',
      apiKey: 'schedule',
      queryParamKey: 'schedule_id',
      valueKey: 'id',
      labelKey: 'title',
    },
    schedule_task: {
      value: form.schedule_task || '',
      dependsOn: 'schedule',
      apiKey: 'schedule_task',
      queryParamKey: 'schedule_id',
      valueKey: 'id',
      labelKey: (item) => `${item.wbs_code} - ${item.task_name}`,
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
    if (show && detail) {
      setForm({
        value: detail.value != null ? ceilTo3Decimals(detail.value).toFixed(3) : '',
        issued_to_type: detail.issued_to_type || 'subcontractor',
        subcontractor: detail.subcontractor?.id || detail.subcontractor || '',
        team: detail.team?.id || detail.team || '',
        package: detail.package || '',
        schedule: detail.schedule || '',
        schedule_task: detail.schedule_task?.id || detail.schedule_task || '',
        start_date: detail.start_date || '',
        due_date: detail.due_date || '',
        scope_description: detail.scope_description || '',
        wo_no: detail.wo_no || '',
      })
    }
  }, [show, detail])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const handleScheduleChange = (e) => {
    const val = e.target.value
    setForm((f) => ({
      ...f,
      schedule: val,
      schedule_task: '',
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (form.issued_to_type === 'subcontractor' && !form.subcontractor) {
      showToast('Subcontractor is required.', 'warning')
      return
    }
    if (form.issued_to_type === 'own_team' && !form.team) {
      showToast('Team is required.', 'warning')
      return
    }
    // On create a blank number is auto-generated; on edit the work order already
    // has one, and `wo_no` is NOT NULL -- so blanking the box was a 400, not a
    // request to re-generate.
    if (!form.wo_no?.trim()) {
      showToast('WO number is required.', 'warning')
      return
    }
    if (form.start_date && form.due_date) {
      const start = new Date(form.start_date)
      const due = new Date(form.due_date)
      if (start > due) {
        showToast('Start date cannot be after due date.', 'warning')
        return
      }
    }

    setSubmitting(true)
    try {
      await workOrderApi.update(detail.id, {
        package: form.package || null,
        issued_to_type: form.issued_to_type,
        subcontractor: form.issued_to_type === 'subcontractor' ? form.subcontractor : null,
        team: form.issued_to_type === 'own_team' ? form.team : null,
        wo_no: form.wo_no.trim(),
        scope_description: form.scope_description || '',
        schedule_task: form.schedule_task || null,
        start_date: form.start_date || null,
        due_date: form.due_date || null,
        value: form.value ? ceilTo3Decimals(form.value).toFixed(3) : '0.000',
      })
      showToast('Work order updated.', 'success')
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to update work order.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Edit Work Order</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>WO No <span className="text-danger">*</span></Form.Label>
              <Form.Control
                value={form.wo_no || ''}
                onChange={(e) => set('wo_no', e.target.value)}
                placeholder="Enter WO number"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Value</Form.Label>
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
                onChange={(e) => {
                  set('issued_to_type', e.target.value)
                  set('subcontractor', '')
                  set('team', '')
                }}
                placeholder="Select Issued To"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              {form.issued_to_type === 'own_team' ? (
                <>
                  <Form.Label>
                    Team <span className="text-danger">*</span>
                  </Form.Label>
                  <UniversalSearchableDropdown
                    options={options.team || []}
                    fetchOptions={fetchers.team}
                    hasMore={hasMoreMap.team}
                    nextUrl={nextUrlMap.team}
                    value={form.team || ''}
                    onChange={(e) => set('team', e.target.value)}
                    placeholder="Select Team"
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                  />
                </>
              ) : (
                <>
                  <Form.Label>
                    Subcontractor <span className="text-danger">*</span>
                  </Form.Label>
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
                </>
              )}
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
                placeholder="Select Package (optional)"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Schedule</Form.Label>
              <UniversalSearchableDropdown
                options={options.schedule || []}
                fetchOptions={fetchers.schedule}
                hasMore={hasMoreMap.schedule}
                nextUrl={nextUrlMap.schedule}
                value={form.schedule || ''}
                onChange={handleScheduleChange}
                placeholder="Select Schedule (optional)"
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Schedule Task</Form.Label>
              <UniversalSearchableDropdown
                options={options.schedule_task || []}
                fetchOptions={fetchers.schedule_task}
                hasMore={hasMoreMap.schedule_task}
                nextUrl={nextUrlMap.schedule_task}
                value={form.schedule_task || ''}
                onChange={(e) => set('schedule_task', e.target.value)}
                placeholder="Select Task (optional)"
                disabled={!form.schedule}
                showIcon={false}
                valueKey="value"
                labelKey="label"
              />
            </Col>
            <Col md={3}>
              <Form.Label>Start Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={form.start_date || ''}
                onChange={(e) => set('start_date', e.target.value)}
              />
            </Col>
            <Col md={3}>
              <Form.Label>Due Date</Form.Label>
              <UniversalDatePicker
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
          submitLabel="Update"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default EditWorkOrderModal

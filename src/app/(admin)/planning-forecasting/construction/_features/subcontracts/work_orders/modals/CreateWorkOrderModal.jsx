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

const CreateWorkOrderModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({
    project: '',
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
  })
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
    if (show) {
      setForm({
        project: '',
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
      schedule: '',
      schedule_task: '',
    }))
  }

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
    if (!form.project) {
      showToast('Project is required.', 'warning')
      return
    }
    if (form.issued_to_type === 'subcontractor' && !form.subcontractor) {
      showToast('Subcontractor is required.', 'warning')
      return
    }
    if (form.issued_to_type === 'own_team' && !form.team) {
      showToast('Team is required.', 'warning')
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
      await workOrderApi.create({
        project: form.project,
        package: form.package || null,
        issued_to_type: form.issued_to_type,
        subcontractor: form.issued_to_type === 'subcontractor' ? form.subcontractor : null,
        team: form.issued_to_type === 'own_team' ? form.team : null,
        scope_description: form.scope_description || '',
        schedule_task: form.schedule_task || null,
        start_date: form.start_date || null,
        due_date: form.due_date || null,
        value: form.value ? ceilTo3Decimals(form.value).toFixed(3) : '0.000',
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
                onChange={handleProjectChange}
                placeholder="Select Project"
                showIcon={false}
                valueKey="value"
                labelKey="label"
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
                disabled={!form.project}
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
                disabled={!form.project}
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
          submitLabel="Create"
          submitting={submitting}
        />
      </Form>
    </Modal>
  )
}

export default CreateWorkOrderModal


import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useEffect, useState } from 'react'
import { Modal, Row, Col, Form, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalFooter from '@/components/ui/ModalFooter'
import InfoAlert from '@/components/ui/InfoAlert'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { measurementApi } from '../../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { ceilTo3Decimals } from '@/utils/numberFormatter'

const CreateEditMeasurementModal = ({
  show,
  onHide,
  project,
  measurementId,
  onSaved,
}) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)

  const {
    options,
    fetchers,
  } = useDependencyDropdowns(measurementApi.getUtils, {
    project: {
      value: project || '',
      queryParamKey: 'project_code',
    },
    boq_line: {
      value: form.boq_line || '',
      dependsOn: 'project',
      apiKey: 'boq_line',
      queryParamKey: 'boq_line',
      responseKey: 'boq_line',
      searchParam: 'boq_line_search',
      pageParam: 'boq_line_page',
      label: 'BOQ Line',
      valueKey: 'id',
      labelKey: (item) => (item.item_name && item.item_name !== 'null' && item.item_name !== 'None') ? `${item.code} - ${item.item_name}` : item.code,
    },
    schedule: {
      value: form.schedule || '',
      dependsOn: 'project',
      apiKey: 'schedule',
      queryParamKey: 'schedule_id',
      responseKey: 'schedule',
      searchParam: 'schedule_search',
      pageParam: 'schedule_page',
      label: 'Schedule',
      valueKey: 'id',
      labelKey: 'title',
    },
    schedule_task: {
      value: form.schedule_task || '',
      dependsOn: 'schedule',
      apiKey: 'schedule_task',
      queryParamKey: 'schedule_task',
      responseKey: 'schedule_task',
      searchParam: 'schedule_task_search',
      pageParam: 'schedule_task_page',
      label: 'Schedule Task',
      valueKey: 'id',
      labelKey: (item) => `${item.wbs_code} - ${item.task_name}`,
    },
  }, {
    syncUrl: false,
  })

  useEffect(() => {
    if (show) {
      if (measurementId) {
        setLoadingDetails(true)
        measurementApi.get(measurementId)
          .then((res) => {
            const m = res?.data || res || {}
            setForm({
              boq_line: m.boq_line || '',
              schedule: m.schedule || m.schedule_id || '',
              schedule_task: m.schedule_task || m.schedule_task_id || '',
              location_ref: m.location_ref || '',
              period_from: m.period_from || '',
              period_to: m.period_to || '',
              current_qty: m.current_qty || '',
              is_joint_measurement: !!m.is_joint_measurement,
            })
          })
          .catch((err) => {
            showToast(err.message || 'Failed to load details.', 'danger')
            onHide()
          })
          .finally(() => setLoadingDetails(false))
      } else {
        setForm({
          boq_line: '',
          schedule: '',
          schedule_task: '',
          location_ref: '',
          period_from: '',
          period_to: '',
          current_qty: '',
          is_joint_measurement: false,
        })
      }
    }
  }, [show, measurementId, project, onHide])

  const set = (k, v) => setForm((f) => ({
    ...f,
    [k]: v,
  }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.boq_line || !form.current_qty) {
      showToast('BOQ line and current quantity are required.', 'warning')
      return
    }
    const currentQtyVal = Number(form.current_qty)
    if (isNaN(currentQtyVal) || currentQtyVal <= 0) {
      showToast('Current quantity must be greater than 0.', 'warning')
      return
    }

    setSubmitting(true)

    const payload = {
      boq_line: form.boq_line,
      schedule_task: form.schedule_task || null,
      location_ref: form.location_ref || '',
      period_from: form.period_from || null,
      period_to: form.period_to || null,
      current_qty: ceilTo3Decimals(form.current_qty).toFixed(3),
      is_joint_measurement: !!form.is_joint_measurement,
    }

    if (!measurementId) {
      payload.project = project
    }

    try {
      if (measurementId) {
        await measurementApi.update(measurementId, payload)
        showToast('Measurement updated.', 'success')
      } else {
        await measurementApi.create(payload)
        showToast('Measurement recorded.', 'success')
      }
      onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to save measurement.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const titleText = measurementId ? 'Update Work Measurement' : 'Record Work Measurement'

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">{titleText}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {loadingDetails ? (
            <div className="text-center py-4 text-muted">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading details…
            </div>
          ) : (
            <>
              <InfoAlert variant="info" className="mb-3">
                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                Cumulative auto-computes; over-measurement beyond BOQ quantity is blocked.
              </InfoAlert>
              <Row className="g-3">
                {/* BOQ Line */}
                <Col md={12}>
                  <Form.Label>BOQ Line <span className="text-danger">*</span></Form.Label>
                  <UniversalSearchableDropdown
                    options={options.boq_line || []}
                    fetchOptions={fetchers.boq_line}
                    value={form.boq_line || ''}
                    onChange={(e) => set('boq_line', e.target.value)}
                    placeholder="Select BOQ line"
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                  />
                </Col>

                {/* Schedule & Schedule Task */}
                <Col md={6}>
                  <Form.Label>Schedule</Form.Label>
                  <UniversalSearchableDropdown
                    options={options.schedule || []}
                    fetchOptions={fetchers.schedule}
                    value={form.schedule || ''}
                    onChange={(e) => {
                      set('schedule', e.target.value)
                      set('schedule_task', '')
                    }}
                    placeholder="Select schedule"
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
                    value={form.schedule_task || ''}
                    onChange={(e) => set('schedule_task', e.target.value)}
                    placeholder={!form.schedule ? 'Select schedule first' : 'Select schedule task'}
                    showIcon={false}
                    valueKey="value"
                    labelKey="label"
                    disabled={!form.schedule}
                  />
                </Col>

                {/* Location Ref & Current Qty */}
                <Col md={6}>
                  <Form.Label>Location Ref</Form.Label>
                  <Form.Control
                    value={form.location_ref || ''}
                    onChange={(e) => set('location_ref', e.target.value)}
                    placeholder="e.g. site/block/level"
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Current Qty <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={form.current_qty || ''}
                    onChange={(e) => set('current_qty', e.target.value)}
                    placeholder="Enter quantity (> 0)"
                  />
                </Col>

                {/* Period From & Period To */}
                <Col md={6}>
                  <Form.Label>Period From</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    value={form.period_from || ''}
                    onChange={(e) => set('period_from', e.target.value)}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label>Period To</Form.Label>
                  <UniversalDatePicker
                    type="date"
                    value={form.period_to || ''}
                    onChange={(e) => set('period_to', e.target.value)}
                  />
                </Col>

                {/* Checkbox */}
                <Col md={12}>
                  <Form.Check
                    label="Is Joint Measurement"
                    checked={!!form.is_joint_measurement}
                    onChange={(e) => set('is_joint_measurement', e.target.checked)}
                  />
                </Col>
              </Row>
            </>
          )}
        </Modal.Body>
        <ModalFooter
          onCancel={onHide}
          submitLabel={measurementId ? 'Update' : 'Record'}
          submitting={submitting}
          submitDisabled={loadingDetails || !form.boq_line || !form.current_qty}
        />
      </Form>
    </Modal>
  )
}

export default CreateEditMeasurementModal

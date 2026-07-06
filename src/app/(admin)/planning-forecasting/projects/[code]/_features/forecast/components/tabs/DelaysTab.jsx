'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Spinner, Table, Badge, Modal, Row, Col, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { delayEventApi } from '../../utils/forecastApi'

export default function DelaysTab({ scheduleId, companyId, can, triggerConfirm }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()

  const {
    delay_type = {},
  } = useModuleUtils(
    delayEventApi.utils,
    {
      delay_type: { default: {} },
    },
    {
      companyId: companyId,
    }
  )

  const delayTypeOptions = useOpt(delay_type)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await delayEventApi.list(scheduleId)
      setRows(d?.delay_events || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [scheduleId])

  useEffect(() => {
    load()
  }, [load])

  const remove = (r) => {
    triggerConfirm({
      actionName: 'Delete Delay Event',
      message: `Are you sure you want to delete this delay event?`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          await delayEventApi.remove(r.id)
          showToast('Delay removed.', 'success')
          load()
        } catch (err) {
          showToast(err.message, 'danger')
        }
      }
    })
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>Log Delay</AppButton>}
      </div>
      {loading ? <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No delay events.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Task</th>
              <th>Type</th>
              <th className="text-center">Start Date</th>
              <th className="text-center">Expected Days</th>
              <th className="text-center">Actual Days</th>
              <th className="text-center">Critical</th>
              <th className="text-center">Status</th>
              {can.update && <th className="text-end">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.task_name || '—'}</td>
                <td className="text-capitalize">{(r.delay_type || '').replace(/_/g, ' ')}</td>
                <td className="small text-center">{r.start_date ? formatDate(r.start_date) : '—'}</td>
                <td className="text-center">{r.expected_days ?? '—'}</td>
                <td className="text-center">{r.actual_days ?? '—'}</td>
                <td className="text-center">{r.impact_on_critical ? <Badge bg="danger">Yes</Badge> : '—'}</td>
                <td className="text-center"><StatusBadge value={r.status} /></td>
                {can.update && (
                  <td className="text-end">
                    <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <DelayModal show={modal.open} onHide={modal.hide} scheduleId={scheduleId} onSuccess={load} delayTypeOptions={delayTypeOptions} />
    </>
  )
}

const DelayModal = ({ show, onHide, scheduleId, onSuccess, delayTypeOptions }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        delay_type: delayTypeOptions?.[0]?.value || 'weather',
        start_date: '',
        expected_days: '',
        description: '',
      })
    }
  }, [show, delayTypeOptions])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await delayEventApi.create({
        schedule: scheduleId,
        delay_type: form.delay_type,
        start_date: form.start_date || null,
        expected_days: form.expected_days === '' ? null : Number(form.expected_days),
        description: form.description,
      })
      showToast('Delay logged.', 'success')
      onSuccess()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to log delay.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Log Delay Event</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Delay Type</Form.Label>
              <UniversalSearchableDropdown
                options={delayTypeOptions}
                value={form.delay_type || ''}
                onChange={(e) => set('delay_type', e.target.value)}
                placeholder="Select delay type"
                showIcon={false}
                compact={true}
                hidePlaceholderOption
              />
            </Col>
            <Col md={6}>
              <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
              <Form.Control type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} required />
            </Col>
            <Col md={6}>
              <Form.Label>Expected Days</Form.Label>
              <Form.Control type="number" value={form.expected_days} onChange={(e) => set('expected_days', e.target.value)} />
            </Col>
            <Col md={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <AppButton variant="soft-secondary" onClick={onHide} disabled={submitting} icon="solar:close-circle-broken">Cancel</AppButton>
          <AppButton variant="primary" type="submit" loading={submitting} icon="solar:diskette-broken">Save</AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

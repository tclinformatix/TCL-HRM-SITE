'use client'

import { useEffect, useState, useCallback } from 'react'
import { Button, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/planning/StatusBadge'
import { showToast } from '@/utils/toast'
import { riskResponseApi } from '../../utils/riskApi'

export default function ResponsesModal({
  show,
  onHide,
  risk,
  can,
  responseStrategyOptions,
}) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ response_kind: 'mitigate', action_description: '', due_date: '' })

  const load = useCallback(async () => {
    if (!risk) return
    setLoading(true)
    try {
      const d = await riskResponseApi.list(risk.id)
      setRows(d?.results || d || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [risk])

  useEffect(() => {
    if (show) load()
  }, [show, load])

  const add = async (e) => {
    e.preventDefault()
    if (!form.action_description.trim()) return showToast('Describe the action.', 'danger')
    setAdding(true)
    try {
      await riskResponseApi.create({
        risk: risk.id,
        response_kind: form.response_kind,
        action_description: form.action_description.trim(),
        due_date: form.due_date || null,
      })
      showToast('Response added.', 'success')
      setForm({ response_kind: 'mitigate', action_description: '', due_date: '' })
      load()
    } catch (err) {
      showToast(err.message || 'Failed to add response.', 'danger')
    } finally {
      setAdding(false)
    }
  }

  const remove = async (r) => {
    try {
      await riskResponseApi.remove(r.id)
      showToast('Removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Responses · {risk?.risk_ref}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <div className="text-muted small">
            <Spinner size="sm" animation="border" className="me-2" />Loading…
          </div>
        ) : rows.length === 0 ? (
          <span className="text-muted small">No responses yet.</span>
        ) : (
          <Table responsive bordered className="align-middle mb-3">
            <thead className="bg-light-subtle">
              <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                <th>Kind</th>
                <th>Action</th>
                <th>Due</th>
                <th>Status</th>
                {can.update && <th></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="text-capitalize">{r.response_kind}</td>
                  <td>{r.action_description}</td>
                  <td className="small">{r.due_date || '—'}</td>
                  <td><StatusBadge value={r.status} /></td>
                  {can.update && (
                    <td className="text-end">
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        onClick={() => remove(r)}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {can.create && (
          <Form onSubmit={add} className="border-top pt-3">
            <Row className="g-2 align-items-end">
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={responseStrategyOptions}
                  value={form.response_kind || ''}
                  label="Kind"
                  onChange={(e) => setForm((f) => ({ ...f, response_kind: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={5}>
                <Form.Label>Action</Form.Label>
                <Form.Control
                  value={form.action_description || ''}
                  onChange={(e) => setForm((f) => ({ ...f, action_description: e.target.value }))}
                />
              </Col>
              <Col md={2}>
                <Form.Label>Due</Form.Label>
                <Form.Control
                  type="date"
                  value={form.due_date || ''}
                  onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                />
              </Col>
              <Col md={2}>
                <AppButton
                  variant="primary"
                  size="sm"
                  type="submit"
                  icon="solar:add-circle-broken"
                  loading={adding}
                >
                  Add
                </AppButton>
              </Col>
            </Row>
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <Button variant="light" onClick={onHide}>Close</Button>
      </Modal.Footer>
    </Modal>
  )
}

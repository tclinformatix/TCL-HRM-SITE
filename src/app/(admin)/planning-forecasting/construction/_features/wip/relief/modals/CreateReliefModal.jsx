'use client'

import { useEffect, useState } from 'react'
import { Button, Col, Form, Modal, Row } from 'react-bootstrap'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import LookupSelect from '../../../../components/LookupSelect'
import { wipApi } from '../../../../utils/wipApi'
import { lookupApi } from '../../../../utils/constructionApi'
import { showToast } from '@/utils/toast'

const n = (v) => Number(v) || 0

const CreateReliefModal = ({ show, onHide, project, projectOptions, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setForm({
        project: project || '',
        relief_date: new Date().toISOString().slice(0, 10),
      })
    }
  }, [show, project])

  const set = (k, v) =>
    setForm((f) => {
      const next = { ...f }
      next[k] = v
      return next
    })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.amount) {
      showToast('Project and amount are required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const created = await wipApi.createRelief({
        project: form.project,
        contract: form.contract || null,
        trigger: 'manual',
        relief_date: form.relief_date,
        narration: form.narration || '',
        lines: [
          {
            cost_center: form.cost_center || null,
            amount_base: Number(form.amount),
          },
        ],
      })
      showToast('Relief document created (draft).', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create relief.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New WIP Relief</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel
            lines={[
              {
                account: 'COGS',
                debit: n(form.amount)
              },
              {
                account: 'WIP',
                credit: n(form.amount)
              },
            ]}
            title="GL Preview"
            note="Relieves cost from WIP to COGS on approval (balance-guarded)."
          />
          <Row className="g-3">
            <Col md={12}>
              <Form.Label>
                Project <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={projectOptions}
                value={form.project || ''}
                onChange={(e) => set('project', e.target.value)}
                placeholder="Select project"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Label>
                Amount <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={form.amount || ''}
                onChange={(e) => set('amount', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label>Relief Date</Form.Label>
              <Form.Control
                type="date"
                value={form.relief_date || ''}
                onChange={(e) => set('relief_date', e.target.value)}
              />
            </Col>
            <Col md={6}>
              <LookupSelect
                label="Cost Center (optional)"
                fetcher={companyId ? () => lookupApi.costCenters(companyId) : null}
                fetchKey={`cc-${companyId}-${show}`}
                value={form.cost_center}
                onChange={(v) => set('cost_center', v)}
                placeholder="Select cost center"
              />
            </Col>
            <Col md={6}>
              <Form.Label>Contract</Form.Label>
              <Form.Control
                value={form.contract || ''}
                onChange={(e) => set('contract', e.target.value)}
                placeholder="contract id (optional)"
              />
            </Col>
            <Col md={12}>
              <Form.Label>Narration</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={form.narration || ''}
                onChange={(e) => set('narration', e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Create'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateReliefModal

'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useEffect, useMemo, useState } from 'react'
import { Modal, Row, Col, Form, Alert } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { glReconciliationApi } from '../utils/glReconciliationApi'

/**
 * Opens a reconciliation for a fiscal period. The as-of date defaults to the period
 * END, not today — a month-end reconciliation must keep reporting the same position
 * when it is re-opened three weeks later.
 */
const CreateReconciliationModal = ({ show, onHide, companyId, periods = [], periodDropdown = {}, onCreated }) => {
  const [periodId, setPeriodId] = useState('')
  const [asOf, setAsOf] = useState('')
  const [remarks, setRemarks] = useState('')
  const [saving, setSaving] = useState(false)

  const periodOptions = useOpt(periods, 'id', (p) => `${p.name} (${p.start_date} → ${p.end_date})${p.status === 'OPEN' ? '' : ` · ${p.status}`}`)
  const selectedPeriod = useMemo(() => periods.find((p) => String(p.id) === String(periodId)), [periods, periodId])

  useEffect(() => {
    if (!show) {
      setPeriodId('')
      setAsOf('')
      setRemarks('')
    }
  }, [show])

  useEffect(() => {
    if (selectedPeriod) setAsOf(selectedPeriod.end_date)
  }, [selectedPeriod])

  const submit = async () => {
    if (!periodId) {
      showToast('Select a fiscal period.', 'warning')
      return
    }
    setSaving(true)
    try {
      const res = await glReconciliationApi.create({
        company_id: companyId,
        period_id: periodId,
        as_of_date: asOf || null,
        remarks: remarks || null,
      })
      showToast('Reconciliation opened and decomposed.', 'success')
      onCreated?.(res?.data)
      onHide?.()
    } catch (e) {
      showToast(e.message || 'Failed to open the reconciliation.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-bold d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:scale-broken" className="fs-20 text-primary" />
          Open Inventory GL Reconciliation
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Alert variant="soft-info" className="border-0 fs-12 d-flex gap-2">
          <IconifyIcon icon="solar:info-circle-bold" className="fs-16 flex-shrink-0 mt-1" />
          <span>
            Both sides are rebuilt as at the cut-off date, so this reconciliation keeps reporting the same position no matter when it is re-opened. It
            explains the gap and links to the documents that fix it — it never posts a balancing entry.
          </span>
        </Alert>
        <Row className="g-3">
          <Col md={12}>
            <UniversalSearchableDropdown
              className="w-100"
              label="Fiscal Period"
              required
              {...periodDropdown}
              options={periodOptions}
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              placeholder="Select the period to reconcile…"
              showIcon={false}
            />
          </Col>
          <Col md={6}>
            <Form.Label className="fs-13 fw-semibold">Cut-off date</Form.Label>
            <UniversalDatePicker
              type="date"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
              min={selectedPeriod?.start_date}
              max={selectedPeriod?.end_date}
            />
            <Form.Text className="text-muted fs-11">Defaults to the period end. Must fall inside the period.</Form.Text>
          </Col>
          <Col md={6}>
            <Form.Label className="fs-13 fw-semibold">Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional context for the reviewer…"
            />
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer>
        <ModalActions
          onCancel={onHide}
          cancelDisabled={saving}
          primaryType="button"
          onPrimarySubmit={submit}
          primaryLabel={saving ? 'Running…' : 'Open & Run'}
          primaryDisabled={saving || !periodId}
        />
      </Modal.Footer>
    </Modal>
  )
}

export default CreateReconciliationModal
